import { db } from "@/lib/db"

export async function extendMembership(renewalOrderId: string, staffActorId: string) {
  return await db.$transaction(async (tx) => {
    const order = await tx.renewalOrder.findUnique({
      where: { id: renewalOrderId },
      include: {
        membership: true,
        selectedPlan: true
      }
    })

    if (!order) throw new Error("Renewal order not found")

    const membership = order.membership
    const now = new Date()

    // Base the new expiry on the current expiry OR today, whichever is later
    const baseDate = membership.expiryDate > now ? membership.expiryDate : now
    
    // Add months
    const newExpiry = new Date(baseDate)
    newExpiry.setMonth(newExpiry.getMonth() + order.selectedPlan.durationMonths)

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
