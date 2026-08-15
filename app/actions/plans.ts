"use server"

import { db } from "@/lib/db"
import { auth } from "@/auth"
import { z } from "zod"
import { createAuditLog } from "@/lib/audit"
import { revalidatePath } from "next/cache"

const planSchema = z.object({
  name: z.string().min(1, "Name is required"),
  durationMonths: z.coerce.number().int().min(1),
  basePricePaise: z.coerce.number().int().min(0),
  discountPaise: z.coerce.number().int().min(0).default(0),
})

export async function createPlan(formData: FormData) {
  const session = await auth()
  if (session?.user?.role !== "OWNER") {
    return { ok: false, error: "Unauthorized" }
  }

  const rawData = {
    name: formData.get("name"),
    durationMonths: formData.get("durationMonths"),
    basePricePaise: formData.get("basePricePaise"),
    discountPaise: formData.get("discountPaise") || 0,
  }

  const result = planSchema.safeParse(rawData)
  if (!result.success) {
    return { ok: false, error: result.error.errors[0].message }
  }

  try {
    const plan = await db.plan.create({
      data: result.data,
    })

    await createAuditLog({
      action: "PLAN_CREATED",
      recordType: "Plan",
      recordId: plan.id,
      afterData: plan,
    })

    revalidatePath("/(owner)/plans")
    return { ok: true, data: plan }
  } catch (error: any) {
    return { ok: false, error: error.message || "Failed to create plan" }
  }
}

export async function togglePlanStatus(planId: string, currentStatus: boolean) {
  const session = await auth()
  if (session?.user?.role !== "OWNER") {
    return { ok: false, error: "Unauthorized" }
  }

  try {
    const plan = await db.plan.findUnique({ where: { id: planId } })
    if (!plan) return { ok: false, error: "Plan not found" }

    const updated = await db.plan.update({
      where: { id: planId },
      data: { active: !currentStatus },
    })

    await createAuditLog({
      action: updated.active ? "PLAN_ACTIVATED" : "PLAN_DEACTIVATED",
      recordType: "Plan",
      recordId: plan.id,
      beforeData: plan,
      afterData: updated,
    })

    revalidatePath("/(owner)/plans")
    return { ok: true, data: updated }
  } catch (error: any) {
    return { ok: false, error: "Failed to update plan status" }
  }
}
