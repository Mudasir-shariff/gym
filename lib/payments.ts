import { db } from "@/lib/db"

export async function recordPayment(paymentId: string, staffId: string) {
  return await db.$transaction(async (tx) => {
    const payment = await tx.payment.findUnique({
      where: { id: paymentId }
    })

    if (!payment) throw new Error("Payment not found")
    if (payment.status === "PAID") return payment // Idempotent

    const updatedPayment = await tx.payment.update({
      where: { id: paymentId },
      data: {
        status: "PAID",
        verifiedAt: new Date(),
        confirmedById: staffId
      }
    })

    // Also update associated renewal orders
    await tx.renewalOrder.updateMany({
      where: { paymentId },
      data: { status: "PAID" }
    })

    // Fulfill add-on orders
    const addOnOrders = await tx.addOnOrder.findMany({
      where: { paymentId }
    })
    
    for (const order of addOnOrders) {
      await tx.addOnOrder.update({
        where: { id: order.id },
        data: { status: "ACTIVE" } // ACTIVE for PT/Diet, could be PAID for products
      })

      // Decrement global stock if capacity is set
      const addOn = await tx.addOn.findUnique({ where: { id: order.addOnId } })
      if (addOn && addOn.capacity !== null) {
        if (addOn.capacity < order.quantity) {
          throw new Error(`Insufficient stock for add-on ${addOn.title}`)
        }
        await tx.addOn.update({
          where: { id: addOn.id },
          data: { capacity: addOn.capacity - order.quantity }
        })
      }
    }

    await tx.auditLog.create({
      data: {
        actor: staffId,
        action: "PAYMENT_CONFIRMED",
        recordType: "Payment",
        recordId: paymentId,
        afterData: updatedPayment as any
      }
    })

    return updatedPayment
  })
}

export async function rejectPayment(paymentId: string, reason: string, staffId: string) {
  return await db.$transaction(async (tx) => {
    const updatedPayment = await tx.payment.update({
      where: { id: paymentId },
      data: {
        status: "REJECTED",
        rejectReason: reason,
        confirmedById: staffId // Using confirmedById to track who rejected it
      }
    })

    await tx.renewalOrder.updateMany({
      where: { paymentId },
      data: { status: "REJECTED" }
    })

    await tx.addOnOrder.updateMany({
      where: { paymentId },
      data: { status: "REJECTED" }
    })

    await tx.auditLog.create({
      data: {
        actor: staffId,
        action: "PAYMENT_REJECTED",
        recordType: "Payment",
        recordId: paymentId,
        afterData: updatedPayment as any
      }
    })

    return updatedPayment
  })
}
