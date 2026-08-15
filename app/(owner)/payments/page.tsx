import { auth } from "@/auth"
import { db } from "@/lib/db"
import { redirect } from "next/navigation"
import { PaymentsQueue } from "./payments-queue"

export default async function PaymentsVerificationPage() {
  const session = await auth()
  if (!session || (session.user.role !== "OWNER" && session.user.role !== "STAFF")) {
    redirect("/login")
  }

  const pendingPayments = await db.payment.findMany({
    where: { status: "PENDING_VERIFICATION" },
    include: {
      member: true,
      renewalOrders: {
        include: { selectedPlan: true }
      },
      addOnOrders: {
        include: { addOn: true }
      }
    },
    orderBy: { updatedAt: "asc" }
  })

  // Format data for the client component
  const formattedQueue = pendingPayments.map(p => ({
    id: p.id,
    memberName: p.member.name,
    memberPhone: p.member.phone,
    amountPaise: p.amountPaise,
    method: p.method,
    utr: p.providerReference || "N/A",
    screenshotUrl: p.screenshotUrl,
    submittedAt: p.updatedAt,
    planName: p.renewalOrders[0]?.selectedPlan.name 
      || (p.addOnOrders[0] ? `Add-on: ${p.addOnOrders[0].addOn.title}` : "Unknown Item")
  }))

  return (
    <div className="p-4 md:p-8 max-w-6xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-bold font-heading text-[var(--accent-primary)]">Verify Payments</h1>
        <p className="text-[var(--text-muted)]">Confirm UTRs from member UPI submissions before extending their membership.</p>
      </div>

      <PaymentsQueue queue={formattedQueue} />
    </div>
  )
}
