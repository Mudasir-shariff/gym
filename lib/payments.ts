import { db } from "@/lib/db"
import { sendWhatsAppMessage } from "./whatsapp"

export async function recordPayment(paymentId: string, staffId: string) {
  const result = await db.$transaction(async (tx) => {
    const payment = await tx.payment.findUnique({
      where: { id: paymentId },
      include: { renewalOrders: true }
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
        afterData: { amountPaise: payment.amountPaise } as any
      }
    })

    return updatedPayment
  })

  // Send WhatsApp Receipt
  const payment = await db.payment.findUnique({ where: { id: paymentId }, include: { renewalOrders: true } })
  if (payment) {
    await sendWhatsAppMessage(
      payment.memberId,
      "PAYMENT_SUCCESS",
      {
        amount: (payment.amountPaise / 100).toFixed(2),
        itemName: payment.renewalOrders.length > 0 ? "Membership Renewal" : "Add-on Purchase",
        receiptId: payment.id
      },
      "TRANSACTIONAL"
    )
  }

  return result
}

export async function rejectPayment(paymentId: string, reason: string, staffId: string) {
  const result = await db.$transaction(async (tx) => {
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
        afterData: { reason } as any
      }
    })

    return updatedPayment
  })

  // Send WhatsApp Failure Alert
  const payment = await db.payment.findUnique({ where: { id: paymentId } })
  if (payment) {
    await sendWhatsAppMessage(
      payment.memberId,
      "PAYMENT_FAILED",
      { reason },
      "TRANSACTIONAL"
    )
  }

  return result
}

export async function createOfflinePayment(
  memberId: string,
  amountPaise: number,
  method: string,
  reference: string | null,
  actorId: string,
  notes?: string
) {
  const result = await db.$transaction(async (tx) => {
    const payment = await tx.payment.create({
      data: {
        memberId,
        amountPaise,
        status: "PAID",
        method,
        providerReference: reference,
        verifiedAt: new Date(),
        confirmedById: actorId
      }
    })

    await tx.auditLog.create({
      data: {
        actor: actorId,
        action: "OFFLINE_PAYMENT",
        recordType: "Payment",
        recordId: payment.id,
        afterData: { amountPaise, method, reference, notes } as any
      }
    })

    return payment
  })

  // Send WhatsApp Receipt
  await sendWhatsAppMessage(
    memberId,
    "PAYMENT_SUCCESS",
    {
      amount: (amountPaise / 100).toFixed(2),
      itemName: "Offline Payment",
      receiptId: result.id
    },
    "TRANSACTIONAL"
  )

  return result
}
