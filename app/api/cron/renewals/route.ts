import { NextResponse } from "next/server"
import { db } from "@/lib/db"
import { sendWhatsAppMessage } from "@/lib/whatsapp"

export async function GET(request: Request) {
  const authHeader = request.headers.get("authorization")
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return new NextResponse("Unauthorized", { status: 401 })
  }

  try {
    const gym = await db.settings.findFirst()
    if (!gym) throw new Error("Gym settings not found")

    const reminderDays = gym.renewalReminderDays as number[] || [14, 7, 3, 0, -3]
    const now = new Date()
    now.setHours(0, 0, 0, 0) // Normalize to start of day for accurate day-diff

    // We only want to send if the difference between expiryDate and today is EXACTLY one of the reminderDays.
    const activeMemberships = await db.membership.findMany({
      where: { status: "ACTIVE" },
      include: { member: true, plan: true }
    })

    let sentCount = 0

    for (const membership of activeMemberships) {
      const expiry = new Date(membership.expiryDate)
      expiry.setHours(0, 0, 0, 0)

      const diffTime = expiry.getTime() - now.getTime()
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))

      if (reminderDays.includes(diffDays)) {
        // Send reminder
        const success = await sendWhatsAppMessage(
          membership.memberId,
          "RENEWAL_REMINDER",
          {
            expiryDate: membership.expiryDate.toLocaleDateString(),
            planName: membership.plan.name
          },
          "TRANSACTIONAL" // Renewal reminders are service messages
        )

        if (success) sentCount++
      }
    }

    return NextResponse.json({ 
      success: true, 
      scanned: activeMemberships.length,
      messagesSent: sentCount
    })
  } catch (error: any) {
    console.error("[Cron: renewals] Error:", error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}
