"use server"

import { db } from "@/lib/db"
import { auth } from "@/auth"
import { revalidatePath } from "next/cache"

export async function toggleStreakNotificationConsent(consent: boolean) {
  const session = await auth()
  if (!session || session.user.role !== "MEMBER" || !session.user.memberId) {
    throw new Error("Unauthorized")
  }

  await db.member.update({
    where: { id: session.user.memberId },
    data: { streakNotificationConsent: consent }
  })

  revalidatePath("/profile")
  return { success: true }
}
