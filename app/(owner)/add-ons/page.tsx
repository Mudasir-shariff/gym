import { auth } from "@/auth"
import { db } from "@/lib/db"
import { redirect } from "next/navigation"
import { UsageTracker } from "./usage-tracker"

export default async function OwnerAddOnsPage() {
  const session = await auth()
  if (!session || (session.user.role !== "OWNER" && session.user.role !== "STAFF")) {
    redirect("/login")
  }

  const addOns = await db.addOn.findMany({
    orderBy: { createdAt: "desc" }
  })

  // Get active PT/Diet orders for usage tracking
  const activeOrders = await db.addOnOrder.findMany({
    where: { 
      status: "ACTIVE",
      usageRemaining: { not: null, gt: 0 }
    },
    include: {
      addOn: true,
      member: true
    },
    orderBy: { updatedAt: "desc" }
  })

  return (
    <div className="p-4 md:p-8 max-w-6xl mx-auto space-y-8">
      <div>
        <h1 className="text-3xl font-bold font-heading text-[var(--accent-primary)]">Manage Add-ons</h1>
        <p className="text-[var(--text-muted)]">Catalogue and usage tracking.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div>
          <h2 className="text-xl font-bold mb-4">Catalogue</h2>
          <div className="space-y-4">
            {addOns.map(addon => (
              <div key={addon.id} className="card-surface p-4 rounded-xl border border-white/5 flex justify-between items-center">
                <div>
                  <h3 className="font-bold">{addon.title}</h3>
                  <div className="text-xs text-[var(--text-muted)] space-x-2">
                    <span className="px-1.5 py-0.5 bg-white/10 rounded">{addon.type}</span>
                    <span>₹{(addon.pricePaise / 100).toFixed(2)}</span>
                    {addon.sessionCount && <span>{addon.sessionCount} Sessions</span>}
                  </div>
                </div>
                <div className="text-right">
                  <span className={`text-xs font-bold px-2 py-1 rounded ${addon.active ? "bg-green-500/20 text-green-400" : "bg-red-500/20 text-red-400"}`}>
                    {addon.active ? "Active" : "Inactive"}
                  </span>
                </div>
              </div>
            ))}
            {addOns.length === 0 && (
              <p className="text-[var(--text-muted)] text-sm">No add-ons created yet. Connect to DB to insert AddOns.</p>
            )}
          </div>
        </div>

        <div>
          <h2 className="text-xl font-bold mb-4">Usage Tracker (Active Sessions)</h2>
          <UsageTracker activeOrders={activeOrders} />
        </div>
      </div>
    </div>
  )
}
