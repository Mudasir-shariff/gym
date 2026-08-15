import { NextResponse } from "next/server"
import { db } from "@/lib/db"

export async function GET(request: Request) {
  const authHeader = request.headers.get("authorization")
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return new NextResponse("Unauthorized", { status: 401 })
  }

  try {
    const alerts: string[] = []

    // 1. Paid payments missing provider reference (UTR)
    const missingUtr = await db.payment.findMany({
      where: { status: "PAID", providerReference: null },
      select: { id: true, amountPaise: true, member: { select: { name: true } } }
    })
    missingUtr.forEach(p => {
      alerts.push(`Payment ${p.id} (₹${p.amountPaise / 100}) for ${p.member.name} is PAID but missing UTR.`)
    })

    // 2. Negative capacity addons
    const negativeCapacity = await db.addOn.findMany({
      where: { capacity: { lt: 0 } },
      select: { id: true, title: true, capacity: true }
    })
    negativeCapacity.forEach(a => {
      alerts.push(`Add-on ${a.title} has negative capacity: ${a.capacity}.`)
    })

    // 3. Negative remaining sessions
    const negativeSessions = await db.addOnOrder.findMany({
      where: { usageRemaining: { lt: 0 } },
      select: { id: true, addOn: { select: { title: true } }, member: { select: { name: true } } }
    })
    negativeSessions.forEach(o => {
      alerts.push(`Member ${o.member.name} has negative usage for ${o.addOn.title}.`)
    })

    if (alerts.length > 0) {
      // Find the owner to get their phone
      const owner = await db.user.findFirst({ where: { role: "OWNER" } })

      const messageContent = `Data Alert! Found ${alerts.length} issues:\n\n` + alerts.join("\n")

      console.log(`\n========================================`)
      console.log(`📱 [WHATSAPP API STUB] => To Owner: ${owner?.phone || "Unknown"}`)
      console.log(`Template: DATA_ALERT`)
      console.log(`Message: ${messageContent}`)
      console.log(`========================================\n`)
    } else {
      console.log(`[Cron: data-alerts] No anomalies found.`)
    }

    return NextResponse.json({ 
      success: true, 
      alertsCount: alerts.length,
      alerts
    })
  } catch (error: any) {
    console.error("[Cron: data-alerts] Error:", error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}
