import { NextResponse } from "next/server"
import { computeAtRiskMembers } from "@/lib/redlist"
import { sendWhatsAppMessage } from "@/lib/whatsapp"

export async function GET(request: Request) {
  const authHeader = request.headers.get("authorization")
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return new NextResponse("Unauthorized", { status: 401 })
  }

  try {
    const newCases = await computeAtRiskMembers()
    
    // For every newly created case, send the care message
    let sentCount = 0
    for (const noShow of newCases) {
      const success = await sendWhatsAppMessage(
        noShow.memberId,
        "NO_SHOW_CARE",
        {},
        "TRANSACTIONAL" // Keeping this transactional as it's a service update about their membership usage
      )
      if (success) sentCount++
    }

    return NextResponse.json({ 
      success: true, 
      scanned: true,
      newCasesFound: newCases.length,
      messagesSent: sentCount
    })
  } catch (error: any) {
    console.error("[Cron: no-shows] Error:", error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}
