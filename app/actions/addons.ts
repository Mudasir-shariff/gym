"use server"

import { db } from "@/lib/db"
import { auth } from "@/auth"
import { revalidatePath } from "next/cache"
import { decrementAddOnUsage } from "@/lib/addons"

export async function createAddOnOrder(addOnId: string, quantity: number) {
  const session = await auth()
  if (!session?.user?.memberId) throw new Error("Unauthorized")

  const addOn = await db.addOn.findUnique({ where: { id: addOnId } })
  if (!addOn) throw new Error("Add-on not found")
  if (!addOn.active) throw new Error("Add-on is not active")

  if (addOn.capacity !== null && addOn.capacity < quantity) {
    throw new Error("Insufficient stock/capacity")
  }

  const settings = await db.settings.findFirst()
  if (!settings) throw new Error("Settings not found")

  const amountPaise = addOn.pricePaise * quantity
  const usageRemaining = addOn.sessionCount ? addOn.sessionCount * quantity : null

  return await db.$transaction(async (tx) => {
    const payment = await tx.payment.create({
      data: {
        memberId: session.user.memberId!,
        amountPaise,
        status: "CREATED",
        method: "UPI_MANUAL"
      }
    })

    const order = await tx.addOnOrder.create({
      data: {
        memberId: session.user.memberId!,
        addOnId,
        quantity,
        amountPaise,
        usageRemaining,
        paymentId: payment.id,
        status: "CREATED"
      }
    })

    return { paymentId: payment.id, amountPaise, ownerUpiId: settings.ownerUpiId }
  })
}

export async function markSessionUsedAction(orderId: string) {
  const session = await auth()
  if (!session || (session.user.role !== "OWNER" && session.user.role !== "STAFF")) {
    throw new Error("Unauthorized")
  }

  await decrementAddOnUsage(orderId, session.user.id)
  revalidatePath("/owner/add-ons")
}
