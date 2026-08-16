"use server"

import { db } from "@/lib/db"
import { auth } from "@/auth"
import { z } from "zod"
import { createAuditLog } from "@/lib/audit"
import { revalidatePath } from "next/cache"

const assignSchema = z.object({
  memberId: z.string(),
  planId: z.string(),
})

export async function assignMembership(formData: FormData) {
  const session = await auth()
  if (!session || (session.user.role !== "OWNER" && session.user.role !== "STAFF")) {
    return { ok: false, error: "Unauthorized" }
  }

  const result = assignSchema.safeParse({
    memberId: formData.get("memberId"),
    planId: formData.get("planId"),
  })

  if (!result.success) return { ok: false, error: "Invalid data" }

  try {
    const plan = await db.plan.findUnique({ where: { id: result.data.planId } })
    if (!plan) return { ok: false, error: "Plan not found" }

    const startDate = new Date()
    // Calculate expiry by adding plan duration months to current date without month rollover bug
    const { addMonths } = await import("@/lib/membership")
    const expiryDate = addMonths(startDate, plan.durationMonths)

    const membership = await db.membership.create({
      data: {
        memberId: result.data.memberId,
        planId: plan.id,
        startDate,
        expiryDate,
        status: "ACTIVE", // Assigning directly makes it ACTIVE. Spec says PENDING or ACTIVE. We'll use ACTIVE.
      }
    })

    await createAuditLog({
      action: "MEMBERSHIP_ASSIGNED",
      recordType: "Membership",
      recordId: membership.id,
      afterData: membership,
    })

    revalidatePath(`/(staff)/members/${result.data.memberId}`)
    return { ok: true, data: membership }
  } catch (error: any) {
    return { ok: false, error: "Failed to assign membership" }
  }
}

const freezeSchema = z.object({
  membershipId: z.string(),
  freezeEnd: z.string().min(1, "End date is required"),
  freezeReason: z.string().min(1, "Reason is required"),
})

export async function freezeMembership(formData: FormData) {
  const session = await auth()
  if (!session || (session.user.role !== "OWNER" && session.user.role !== "STAFF")) return { ok: false, error: "Unauthorized" }

  const result = freezeSchema.safeParse({
    membershipId: formData.get("membershipId"),
    freezeEnd: formData.get("freezeEnd"),
    freezeReason: formData.get("freezeReason"),
  })

  if (!result.success) return { ok: false, error: result.error.errors[0].message }

  try {
    const mem = await db.membership.findUnique({ where: { id: result.data.membershipId } })
    if (!mem) return { ok: false, error: "Not found" }

    const updated = await db.membership.update({
      where: { id: mem.id },
      data: {
        status: "FROZEN",
        freezeStart: new Date(),
        freezeEnd: new Date(result.data.freezeEnd),
        freezeReason: result.data.freezeReason,
      }
    })

    await createAuditLog({
      action: "MEMBERSHIP_FROZEN",
      recordType: "Membership",
      recordId: mem.id,
      beforeData: mem,
      afterData: updated,
    })

    revalidatePath(`/(staff)/members/${mem.memberId}`)
    return { ok: true }
  } catch (error) {
    return { ok: false, error: "Failed to freeze" }
  }
}

export async function resumeMembership(membershipId: string) {
  const session = await auth()
  if (!session || (session.user.role !== "OWNER" && session.user.role !== "STAFF")) return { ok: false, error: "Unauthorized" }

  try {
    const mem = await db.membership.findUnique({ where: { id: membershipId } })
    if (!mem) return { ok: false, error: "Not found" }

    const updated = await db.membership.update({
      where: { id: mem.id },
      data: {
        status: "ACTIVE",
        freezeStart: null,
        freezeEnd: null,
      }
    })

    await createAuditLog({
      action: "MEMBERSHIP_RESUMED",
      recordType: "Membership",
      recordId: mem.id,
      beforeData: mem,
      afterData: updated,
    })

    revalidatePath(`/(staff)/members/${mem.memberId}`)
    return { ok: true }
  } catch (error) {
    return { ok: false, error: "Failed to resume" }
  }
}

const cancelSchema = z.object({
  membershipId: z.string(),
  cancelReason: z.string().min(1, "Reason is required"),
})

export async function cancelMembership(formData: FormData) {
  const session = await auth()
  if (!session || (session.user.role !== "OWNER" && session.user.role !== "STAFF")) return { ok: false, error: "Unauthorized" }

  const result = cancelSchema.safeParse({
    membershipId: formData.get("membershipId"),
    cancelReason: formData.get("cancelReason"),
  })

  if (!result.success) return { ok: false, error: result.error.errors[0].message }

  try {
    const mem = await db.membership.findUnique({ where: { id: result.data.membershipId } })
    if (!mem) return { ok: false, error: "Not found" }

    const updated = await db.membership.update({
      where: { id: mem.id },
      data: {
        status: "CANCELLED",
        cancelReason: result.data.cancelReason,
      }
    })

    await createAuditLog({
      action: "MEMBERSHIP_CANCELLED",
      recordType: "Membership",
      recordId: mem.id,
      beforeData: mem,
      afterData: updated,
    })

    revalidatePath(`/(staff)/members/${mem.memberId}`)
    return { ok: true }
  } catch (error) {
    return { ok: false, error: "Failed to cancel" }
  }
}
