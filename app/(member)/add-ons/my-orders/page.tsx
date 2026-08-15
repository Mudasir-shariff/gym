import { auth } from "@/auth"
import { db } from "@/lib/db"
import Link from "next/link"
import { redirect } from "next/navigation"

export default async function MyOrdersPage() {
  const session = await auth()
  if (!session?.user?.memberId) redirect("/login")

  const orders = await db.addOnOrder.findMany({
    where: { memberId: session.user.memberId },
    include: { addOn: true },
    orderBy: { createdAt: "desc" }
  })

  return (
    <div className="max-w-4xl mx-auto space-y-6 p-4">
      <div className="flex items-center gap-4 mb-8">
        <Link href="/add-ons" className="text-[var(--text-muted)] hover:text-white">← Back</Link>
        <h1 className="text-3xl font-bold font-heading text-[var(--accent-primary)]">My Purchases</h1>
      </div>

      {orders.length === 0 ? (
        <div className="text-center py-20 text-[var(--text-muted)] border border-white/5 rounded-xl">
          You haven't bought any add-ons yet.
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map(order => (
            <div key={order.id} className="card-surface p-6 rounded-xl border border-white/5 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <h3 className="font-bold text-lg">{order.addOn.title}</h3>
                  <span className="text-xs px-2 py-1 bg-white/10 rounded text-[var(--text-muted)]">
                    {order.addOn.type}
                  </span>
                </div>
                <div className="text-sm text-[var(--text-muted)] space-x-4">
                  <span>Qty: {order.quantity}</span>
                  <span>Total: ₹{(order.amountPaise / 100).toFixed(2)}</span>
                  <span>{new Date(order.createdAt).toLocaleDateString()}</span>
                </div>
                
                {order.status === "ACTIVE" && order.usageRemaining !== null && (
                  <div className="mt-3 inline-flex items-center gap-2 bg-green-500/10 text-green-400 px-3 py-1.5 rounded-lg border border-green-500/20 text-sm">
                    <span className="font-bold">{order.usageRemaining}</span> sessions remaining
                  </div>
                )}
              </div>

              <div className="text-right">
                <span className={`px-3 py-1 rounded text-xs font-bold border ${
                  order.status === "ACTIVE" || order.status === "PAID" ? "bg-green-500/20 text-green-400 border-green-500/30" :
                  order.status === "PENDING_VERIFICATION" || order.status === "CREATED" ? "bg-yellow-500/20 text-yellow-400 border-yellow-500/30" :
                  order.status === "COMPLETED" ? "bg-blue-500/20 text-blue-400 border-blue-500/30" :
                  "bg-white/10 text-white/50 border-white/20"
                }`}>
                  {order.status}
                </span>
                {order.paymentId && order.status === "PAID" && (
                  <div className="mt-2 text-xs">
                    <Link href={`/receipts/${order.paymentId}`} className="text-[var(--accent-primary)] hover:underline">
                      View Receipt
                    </Link>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
