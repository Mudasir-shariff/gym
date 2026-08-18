"use server"

import { db } from "@/lib/db"
import { auth } from "@/auth"
import { z } from "zod"
import { createAuditLog } from "@/lib/audit"
import { revalidatePath } from "next/cache"
import { changeMembershipPlan } from "@/lib/membership"
import { createOfflinePayment } from "@/lib/payments"

const memberSchema = z.object({
  name: z.string().min(1, "Name is required"),
  phone: z.string().min(10, "Valid phone number required"),
  assignedTrainer: z.string().optional(),
})

export async function createMember(formData: FormData) {
  const session = await auth()
  if (!session || (session.user.role !== "OWNER" && session.user.role !== "STAFF")) {
    return { ok: false, error: "Unauthorized" }
  }

  const rawData = {
    name: formData.get("name"),
    phone: formData.get("phone"),
    assignedTrainer: formData.get("assignedTrainer") || undefined,
  }

  const result = memberSchema.safeParse(rawData)
  if (!result.success) {
    return { ok: false, error: result.error.errors[0].message }
  }

  try {
    // We use a transaction because we must create the Member and their User account together.
    const member = await db.$transaction(async (tx: any) => {
      // 1. Create the member
      const newMember = await tx.member.create({
        data: {
          name: result.data.name,
          phone: result.data.phone,
          assignedTrainer: result.data.assignedTrainer,
        }
      })

      // 2. Create the User so they can login via OTP
      await tx.user.create({
        data: {
          phone: result.data.phone,
          role: "MEMBER",
          memberId: newMember.id
        }
      })

      return newMember
    })

    await createAuditLog({
      action: "MEMBER_CREATED",
      recordType: "Member",
      recordId: member.id,
      afterData: member,
    })

    revalidatePath("/(staff)/members")
    return { ok: true, data: member }
  } catch (error: any) {
    if (error.code === 'P2002') {
      return { ok: false, error: "A member with this phone number already exists." }
    }
    return { ok: false, error: error.message || "Failed to create member" }
  }
}

export async function removeMemberAction(memberId: string, reason: string) {
  const session = await auth()
  if (!session || session.user.role !== "OWNER") {
    return { ok: false, error: "Unauthorized" }
  }

  const member = await db.member.update({
    where: { id: memberId },
    data: { status: "CANCELLED" }
  })

  // Also cancel any active/pending memberships
  await db.membership.updateMany({
    where: {
      memberId,
      status: { in: ["ACTIVE", "FROZEN", "PENDING"] }
    },
    data: {
      status: "CANCELLED",
      cancelReason: reason
    }
  })

  await createAuditLog({
    action: "MEMBER_REMOVED",
    recordType: "Member",
    recordId: memberId,
    afterData: { status: "CANCELLED", reason } as any,
  })

  revalidatePath("/(staff)/members")
  return { ok: true }
}

export async function restoreMemberAction(memberId: string, reason: string) {
  const session = await auth()
  if (!session || session.user.role !== "OWNER") {
    return { ok: false, error: "Unauthorized" }
  }

  const member = await db.member.update({
    where: { id: memberId },
    data: { status: "ACTIVE" }
  })

  await createAuditLog({
    action: "MEMBER_RESTORED",
    recordType: "Member",
    recordId: memberId,
    afterData: { status: "ACTIVE", reason } as any,
  })

  revalidatePath("/(staff)/members")
  return { ok: true }
}

export async function changePlanAction(membershipId: string, newPlanId: string, amountPaise: number) {
  const session = await auth()
  if (!session || session.user.role !== "OWNER") {
    return { ok: false, error: "Unauthorized" }
  }

  try {
    await changeMembershipPlan(membershipId, newPlanId, amountPaise, session.user.id)
    revalidatePath("/(staff)/members/[id]", "page")
    return { ok: true }
  } catch (error: any) {
    return { ok: false, error: error.message }
  }
}

export async function grantAddOnAction(memberId: string, addOnId: string, reason: string) {
  const session = await auth()
  if (!session || session.user.role !== "OWNER") {
    return { ok: false, error: "Unauthorized" }
  }

  try {
    const addOn = await db.addOn.findUnique({ where: { id: addOnId } })
    if (!addOn) throw new Error("AddOn not found")

    await db.$transaction(async (tx) => {
      // Create a ₹0 payment since it's a complimentary grant
      const payment = await tx.payment.create({
        data: {
          memberId,
          amountPaise: 0,
          status: "PAID",
          method: "CASH", // Effectively no money changed hands
          confirmedById: session.user.id,
          verifiedAt: new Date()
        }
      })

      // Decrement stock
      if (addOn.capacity !== null) {
        if (addOn.capacity < 1) throw new Error("Insufficient stock")
        await tx.addOn.update({
          where: { id: addOn.id },
          data: { capacity: addOn.capacity - 1 }
        })
      }

      await tx.addOnOrder.create({
        data: {
          memberId,
          addOnId,
          amountPaise: 0,
          status: "ACTIVE",
          paymentId: payment.id,
          usageRemaining: addOn.sessionCount
        }
      })

      await tx.auditLog.create({
        data: {
          actor: session.user.id,
          action: "MANUAL_ADDON_GRANT",
          recordType: "AddOn",
          recordId: addOn.id,
          afterData: { memberId, reason } as any
        }
      })
    })

    revalidatePath("/(staff)/members/[id]", "page")
    return { ok: true }
  } catch (error: any) {
    return { ok: false, error: error.message }
  }
}

export async function recordOfflinePaymentAction(memberId: string, amountPaise: number, method: string, reference: string, notes: string) {
  const session = await auth()
  if (!session || (session.user.role !== "OWNER" && session.user.role !== "STAFF")) {
    return { ok: false, error: "Unauthorized" }
  }

  try {
    await createOfflinePayment(memberId, amountPaise, method, reference || null, session.user.id, notes)
    revalidatePath("/(staff)/members/[id]", "page")
    return { ok: true }
  } catch (error: any) {
    return { ok: false, error: error.message }
  }
}
