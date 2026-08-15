import { NextResponse } from "next/server"
import { db } from "@/lib/db"

export async function GET(request: Request) {
  const authHeader = request.headers.get("authorization")
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return new NextResponse("Unauthorized", { status: 401 })
  }

  try {
    const now = new Date()
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    const startOfTomorrow = new Date(startOfToday.getTime() + 24 * 60 * 60 * 1000)
    const endOfTomorrow = new Date(startOfTomorrow.getTime() + 24 * 60 * 60 * 1000)

    // 1. Check-ins today
    const checkins = await db.attendance.count({
      where: { checkInAt: { gte: startOfToday } }
    })

    // 2. Revenue today
    const revenueAgg = await db.payment.aggregate({
      _sum: { amountPaise: true },
      where: { status: "PAID", verifiedAt: { gte: startOfToday } }
    })
    const revenue = (revenueAgg._sum.amountPaise || 0) / 100

    // 3. New no-shows today
    const newNoShows = await db.noShowCase.count({
      where: { createdAt: { gte: startOfToday } }
    })

    // 4. PT Sessions expected tomorrow
    const tomorrowPT = await db.addOnOrder.count({
      where: { 
        status: { in: ["ACTIVE"] },
        addOn: { type: "PT" }
      }
    })

    // 5. Manual overrides today
    const manualActions = await db.auditLog.findMany({
      where: {
        timestamp: { gte: startOfToday },
        action: { in: ["MEMBER_REMOVED", "MEMBER_RESTORED", "PLAN_CHANGED", "OFFLINE_PAYMENT", "MANUAL_ADDON_GRANT"] }
      }
    })

    // Find the owner to get their phone
    const owner = await db.user.findFirst({ where: { role: "OWNER" } })

    let messageContent = `Daily Summary: ${checkins} check-ins, ₹${revenue} collected, ${newNoShows} new no-shows, ${tomorrowPT} active PT packages for tomorrow.`

    if (manualActions.length > 0) {
      messageContent += `\n\nManual Overrides Today (${manualActions.length}):\n`
      manualActions.forEach(a => {
        messageContent += `- ${a.action} by ${a.actor} (Record: ${a.recordId})\n`
      })
    }

    console.log(`\n========================================`)
    console.log(`📱 [WHATSAPP API STUB] => To Owner: ${owner?.phone || "Unknown"}`)
    console.log(`Template: OWNER_SUMMARY`)
    console.log(`Message: ${messageContent}`)
    console.log(`========================================\n`)

    return NextResponse.json({ 
      success: true, 
      summary: { checkins, revenue, newNoShows, tomorrowPT, manualOverrides: manualActions.length }
    })
  } catch (error: any) {
    console.error("[Cron: owner-summary] Error:", error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}
