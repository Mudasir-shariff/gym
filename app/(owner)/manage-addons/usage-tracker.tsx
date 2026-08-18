"use client"

import { useState } from "react"
import { markSessionUsedAction } from "@/app/actions/addons"

type OrderWithDetails = {
  id: string
  usageRemaining: number | null
  createdAt: Date
  member: { name: string; phone: string | null }
  addOn: { title: string; type: string }
}

export function UsageTracker({ activeOrders }: { activeOrders: OrderWithDetails[] }) {
  const [processingId, setProcessingId] = useState<string | null>(null)

  const handleMarkUsed = async (id: string) => {
    if (!confirm("Mark one session as used for this member?")) return
    setProcessingId(id)
    try {
      await markSessionUsedAction(id)
    } catch (err: any) {
      alert(err.message || "Failed to mark session used")
    } finally {
      setProcessingId(null)
    }
  }

  if (activeOrders.length === 0) {
    return (
      <div className="card-surface p-6 rounded-xl border border-white/5 text-center text-[var(--text-muted)] text-sm">
        No active PT or Diet packages with remaining sessions.
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {activeOrders.map(order => (
        <div key={order.id} className="card-surface p-4 rounded-xl border border-white/5">
          <div className="flex justify-between items-start mb-4">
            <div>
              <h3 className="font-bold">{order.member.name}</h3>
              <p className="text-xs text-[var(--text-muted)]">{order.member.phone}</p>
              <div className="mt-2 text-sm text-[var(--accent-primary)] font-bold">
                {order.addOn.title}
              </div>
            </div>
            <div className="text-right">
              <div className="text-2xl font-black">{order.usageRemaining}</div>
              <div className="text-xs text-[var(--text-muted)] uppercase tracking-wider">Remaining</div>
            </div>
          </div>
          <button 
            onClick={() => handleMarkUsed(order.id)}
            disabled={processingId === order.id}
            className="w-full py-2 bg-white/5 hover:bg-white/10 text-white font-bold rounded-lg border border-white/10 transition-colors disabled:opacity-50"
          >
            {processingId === order.id ? "Updating..." : "Mark 1 Session Used"}
          </button>
        </div>
      ))}
    </div>
  )
}
