"use server"

import { db } from "@/lib/db"
import { auth } from "@/auth"
import { z } from "zod"
import { createAuditLog } from "@/lib/audit"
import { revalidatePath } from "next/cache"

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
