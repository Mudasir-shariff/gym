import { db } from "@/lib/db"

export function addMonths(date: Date, months: number): Date {
  const result = new Date(date)
  const expectedMonth = (result.getMonth() + months) % 12
  const normalizedExpectedMonth = expectedMonth < 0 ? expectedMonth + 12 : expectedMonth
  result.setMonth(result.getMonth() + months)
  if (result.getMonth() !== normalizedExpectedMonth) {
    result.setDate(0)
  }
  return result
}

export async function extendMembership(membershipId: string, newExpiry: Date, staffActorId: string) {
  return await db.$transaction(async (tx) => {
    const membership = await tx.membership.findUnique({
      where: { id: membershipId }
    })

    if (!membership) throw new Error("Membership not found")

    const updatedMembership = await tx.membership.update({
      where: { id: membership.id },
      data: {
        expiryDate: newExpiry,
        status: "ACTIVE" // If it was EXPIRED, it becomes ACTIVE again
      }
    })

    await tx.auditLog.create({
      data: {
        actor: staffActorId,
        action: "MEMBERSHIP_EXTENDED",
        recordType: "Membership",
        recordId: membership.id,
        beforeData: membership as any,
        afterData: updatedMembership as any
      }
    })

    return updatedMembership
  })
}

export async function changeMembershipPlan(membershipId: string, newPlanId: string, amountPaise: number, actorId: string) {
  return await db.$transaction(async (tx) => {
    const membership = await tx.membership.findUnique({
      where: { id: membershipId }
    })

    if (!membership) throw new Error("Membership not found")

    const updatedMembership = await tx.membership.update({
      where: { id: membershipId },
      data: { planId: newPlanId }
    })

    await tx.auditLog.create({
      data: {
        actor: actorId,
        action: "PLAN_CHANGED",
        recordType: "Membership",
        recordId: membershipId,
        beforeData: { planId: membership.planId, expiryDate: membership.expiryDate } as any,
        afterData: { planId: newPlanId, expiryDate: updatedMembership.expiryDate, amountPaid: amountPaise } as any
      }
    })

    return updatedMembership
  })
}
