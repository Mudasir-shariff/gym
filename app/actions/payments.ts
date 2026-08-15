"use server"

import { db } from "@/lib/db"
import { auth } from "@/auth"
import { revalidatePath } from "next/cache"
import { recordPayment, rejectPayment } from "@/lib/payments"
import { extendMembership } from "@/lib/membership"

export async function createRenewalOrder(membershipId: string, planId: string) {
  const session = await auth()
  if (!session?.user?.memberId) throw new Error("Unauthorized")

  const plan = await db.plan.findUnique({ where: { id: planId } })
  if (!plan) throw new Error("Plan not found")

  const settings = await db.settings.findFirst()
  if (!settings) throw new Error("Settings not found")

  const amountPaise = plan.basePricePaise - plan.discountPaise

  return await db.$transaction(async (tx) => {
    const payment = await tx.payment.create({
      data: {
        memberId: session.user.memberId!,
        amountPaise,
        status: "CREATED",
        method: "UPI_MANUAL"
      }
    })

    const order = await tx.renewalOrder.create({
      data: {
        membershipId,
        selectedPlanId: planId,
        amountPaise,
        discountPaise: plan.discountPaise,
        paymentId: payment.id,
        status: "CREATED"
      }
    })

    return { paymentId: payment.id, amountPaise, ownerUpiId: settings.ownerUpiId }
  })
}

export async function submitUtrForPayment(paymentId: string, utr: string, screenshotUrl?: string) {
  const session = await auth()
  if (!session?.user?.memberId) throw new Error("Unauthorized")

  await db.payment.update({
    where: { id: paymentId, memberId: session.user.memberId },
    data: {
      providerReference: utr,
      screenshotUrl,
      status: "PENDING_VERIFICATION"
    }
  })

  await db.renewalOrder.updateMany({
    where: { paymentId },
    data: { status: "PENDING_VERIFICATION" }
  })

  revalidatePath("/renew")
}

export async function confirmPaymentAction(paymentId: string) {
  const session = await auth()
  if (!session || (session.user.role !== "OWNER" && session.user.role !== "STAFF")) {
    throw new Error("Unauthorized")
  }

  // Record payment
  await recordPayment(paymentId, session.user.id)

  // Find renewal order to extend membership
  const orders = await db.renewalOrder.findMany({
    where: { paymentId },
    include: { membership: true, selectedPlan: true }
  })

  for (const order of orders) {
    const baseDate = order.membership.expiryDate > new Date() ? order.membership.expiryDate : new Date()
    const newExpiry = new Date(baseDate)
    newExpiry.setMonth(newExpiry.getMonth() + order.selectedPlan.durationMonths)

    await extendMembership(order.membershipId, newExpiry, session.user.id)
  }

  revalidatePath("/payments")
}

export async function rejectPaymentAction(paymentId: string, reason: string) {
  const session = await auth()
  if (!session || (session.user.role !== "OWNER" && session.user.role !== "STAFF")) {
    throw new Error("Unauthorized")
  }

  await rejectPayment(paymentId, reason, session.user.id)

  revalidatePath("/payments")
}
