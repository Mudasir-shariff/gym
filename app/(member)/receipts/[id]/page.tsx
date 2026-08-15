import { auth } from "@/auth"
import { db } from "@/lib/db"
import { notFound, redirect } from "next/navigation"

export default async function ReceiptPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session) redirect("/login")

  const { id } = await params
  
  const payment = await db.payment.findUnique({
    where: { id },
    include: {
      member: true,
      renewalOrders: {
        include: { selectedPlan: true }
      }
    }
  })

  if (!payment || payment.status !== "PAID") return notFound()

  // Only the member themselves or an owner/staff can view it
  if (session.user.role === "MEMBER" && payment.memberId !== session.user.memberId) {
    return notFound()
  }

  const order = payment.renewalOrders[0]
  if (!order) return notFound()

  const staffActor = payment.confirmedById 
    ? await db.user.findUnique({ where: { id: payment.confirmedById } }) 
    : null

  const staffEmail = staffActor?.email || staffActor?.phone || payment.confirmedById || "System"

  const settings = await db.settings.findFirst()

  return (
    <div className="max-w-2xl mx-auto p-4 md:p-8">
      <div className="card-surface p-8 rounded-xl border border-white/10 relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-2 bg-[var(--accent-primary)]"></div>
        
        <div className="flex justify-between items-start mb-8 border-b border-white/10 pb-6">
          <div>
            <h1 className="text-3xl font-black text-white">{settings?.gymName || "Gym"}</h1>
            <p className="text-[var(--text-muted)] text-sm uppercase tracking-wider mt-1">Payment Receipt</p>
          </div>
          <div className="text-right">
            <p className="font-mono text-sm text-[var(--text-muted)]">Receipt #{payment.id.slice(-8).toUpperCase()}</p>
            <p className="text-sm">{payment.verifiedAt?.toLocaleDateString()}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-8 mb-8">
          <div>
            <p className="text-xs text-[var(--text-muted)] uppercase tracking-wider mb-1">Billed To</p>
            <p className="font-bold">{payment.member.name}</p>
            <p className="text-sm text-[var(--text-muted)]">{payment.member.phone}</p>
          </div>
          <div className="text-right">
            <p className="text-xs text-[var(--text-muted)] uppercase tracking-wider mb-1">Confirmed By</p>
            <p className="font-bold">{staffEmail}</p>
          </div>
        </div>

        <div className="bg-white/5 rounded-lg p-4 mb-8">
          <div className="flex justify-between items-center border-b border-white/5 pb-2 mb-2">
            <span className="font-bold">Description</span>
            <span className="font-bold">Amount</span>
          </div>
          <div className="flex justify-between items-center text-sm mb-1">
            <span>Membership Renewal - {order.selectedPlan.name}</span>
            <span>₹{(order.selectedPlan.basePricePaise / 100).toFixed(2)}</span>
          </div>
          {order.discountPaise > 0 && (
            <div className="flex justify-between items-center text-sm text-green-400 mb-2">
              <span>Discount</span>
              <span>- ₹{(order.discountPaise / 100).toFixed(2)}</span>
            </div>
          )}
          <div className="flex justify-between items-center pt-4 mt-2 border-t border-white/5 font-black text-xl text-[var(--accent-primary)]">
            <span>Total Paid</span>
            <span>₹{(payment.amountPaise / 100).toFixed(2)}</span>
          </div>
        </div>

        <div className="text-sm text-[var(--text-muted)] space-y-1">
          <p><span className="w-32 inline-block">Payment Method:</span> <span className="font-bold text-white">{payment.method}</span></p>
          {payment.providerReference && (
            <p><span className="w-32 inline-block">Reference / UTR:</span> <span className="font-bold text-white font-mono">{payment.providerReference}</span></p>
          )}
        </div>

        <div className="mt-8 pt-6 border-t border-white/10 text-center text-xs text-[var(--text-muted)]">
          Thank you for your payment. This is a computer generated receipt.
        </div>
      </div>
    </div>
  )
}
