"use client"

import { useState } from "react"
import { confirmPaymentAction, rejectPaymentAction } from "@/app/actions/payments"

type QueueItem = {
  id: string
  memberName: string
  memberPhone: string | null
  amountPaise: number
  method: string
  utr: string
  screenshotUrl: string | null
  submittedAt: Date
  planName: string
}

export function PaymentsQueue({ queue }: { queue: QueueItem[] }) {
  const [processingId, setProcessingId] = useState<string | null>(null)

  const handleConfirm = async (id: string) => {
    if (!confirm("Confirm this payment and extend the membership?")) return
    setProcessingId(id)
    try {
      await confirmPaymentAction(id)
    } catch (err) {
      console.error(err)
      alert("Failed to confirm")
    } finally {
      setProcessingId(null)
    }
  }

  const handleReject = async (id: string) => {
    const reason = prompt("Enter reason for rejection:")
    if (!reason) return
    setProcessingId(id)
    try {
      await rejectPaymentAction(id, reason)
    } catch (err) {
      console.error(err)
      alert("Failed to reject")
    } finally {
      setProcessingId(null)
    }
  }

  if (queue.length === 0) {
    return (
      <div className="card-surface p-12 text-center rounded-xl border border-white/5">
        <div className="text-4xl mb-4">🎉</div>
        <h3 className="text-xl font-bold">All caught up!</h3>
        <p className="text-[var(--text-muted)]">No payments waiting for verification.</p>
      </div>
    )
  }

  return (
    <div className="card-surface rounded-xl border border-white/5 overflow-x-auto">
      <table className="w-full text-left border-collapse min-w-[800px]">
        <thead>
          <tr className="border-b border-white/10 text-sm text-[var(--text-muted)]">
            <th className="p-4 font-medium">Member</th>
            <th className="p-4 font-medium">Plan</th>
            <th className="p-4 font-medium">Amount</th>
            <th className="p-4 font-medium">Method</th>
            <th className="p-4 font-medium">UTR/Ref</th>
            <th className="p-4 font-medium">Submitted</th>
            <th className="p-4 font-medium">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-white/5">
          {queue.map(item => (
            <tr key={item.id} className="hover:bg-white/5 transition-colors">
              <td className="p-4">
                <div className="font-bold">{item.memberName}</div>
                <div className="text-xs text-[var(--text-muted)]">{item.memberPhone}</div>
              </td>
              <td className="p-4 text-sm">{item.planName}</td>
              <td className="p-4 font-bold text-[var(--accent-primary)]">
                ₹{(item.amountPaise / 100).toFixed(2)}
              </td>
              <td className="p-4">
                <span className="bg-blue-500/20 text-blue-200 px-2 py-1 rounded text-xs font-bold border border-blue-500/30">
                  {item.method}
                </span>
              </td>
              <td className="p-4 font-mono text-xs">{item.utr}</td>
              <td className="p-4 text-xs text-[var(--text-muted)]">
                {new Date(item.submittedAt).toLocaleString()}
              </td>
              <td className="p-4">
                <div className="flex gap-2">
                  <button 
                    onClick={() => handleConfirm(item.id)}
                    disabled={processingId === item.id}
                    className="px-3 py-1 bg-green-500/20 text-green-400 border border-green-500/50 hover:bg-green-500/30 rounded text-sm font-bold disabled:opacity-50 transition-colors"
                  >
                    Confirm
                  </button>
                  <button 
                    onClick={() => handleReject(item.id)}
                    disabled={processingId === item.id}
                    className="px-3 py-1 bg-red-500/20 text-red-400 border border-red-500/50 hover:bg-red-500/30 rounded text-sm font-bold disabled:opacity-50 transition-colors"
                  >
                    Reject
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
