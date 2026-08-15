import { db } from "@/lib/db"

export async function decrementAddOnUsage(orderId: string, staffActorId: string) {
  return await db.$transaction(async (tx) => {
    const order = await tx.addOnOrder.findUnique({
      where: { id: orderId }
    })

    if (!order) throw new Error("Add-on order not found")
    if (order.status !== "ACTIVE" && order.status !== "PAID") {
      throw new Error(`Cannot use add-on with status ${order.status}`)
    }
    
    if (order.usageRemaining !== null) {
      if (order.usageRemaining <= 0) {
        throw new Error("No usage remaining for this add-on")
      }

      const updatedOrder = await tx.addOnOrder.update({
        where: { id: orderId },
        data: {
          usageRemaining: order.usageRemaining - 1,
          status: order.usageRemaining - 1 === 0 ? "COMPLETED" : order.status
        }
      })

      await tx.auditLog.create({
        data: {
          actor: staffActorId,
          action: "ADDON_USAGE_DECREMENTED",
          recordType: "AddOnOrder",
          recordId: orderId,
          beforeData: { usageRemaining: order.usageRemaining },
          afterData: { usageRemaining: updatedOrder.usageRemaining, status: updatedOrder.status }
        }
      })

      return updatedOrder
    }

    return order // Unlimited usage
  })
}
