"use client"

import { useState } from "react"
import Link from "next/link"
import { FollowUpModal } from "./follow-up-modal"

export function RedListViewClient({ cases, filter }: { cases: any[], filter: string }) {
  const [selectedCaseId, setSelectedCaseId] = useState<string | null>(null)

  const getFilterStyle = (f: string) => {
    return filter === f 
      ? "bg-[var(--accent-primary)] text-white border-[var(--accent-primary)]" 
      : "bg-black/30 border-white/10 text-[var(--text-muted)] hover:border-white/30"
  }

  return (
    <div className="space-y-6">
      <div className="flex gap-2 flex-wrap">
        <Link href="?filter=all" className={`px-4 py-2 rounded-full border text-sm font-bold transition-colors ${getFilterStyle("all")}`}>All Risk</Link>
        <Link href="?filter=10-14" className={`px-4 py-2 rounded-full border text-sm font-bold transition-colors ${getFilterStyle("10-14")}`}>10–14 days</Link>
        <Link href="?filter=15-21" className={`px-4 py-2 rounded-full border text-sm font-bold transition-colors ${getFilterStyle("15-21")}`}>15–21 days</Link>
        <Link href="?filter=22+" className={`px-4 py-2 rounded-full border text-sm font-bold transition-colors ${getFilterStyle("22+")}`}>22+ days</Link>
        <Link href="?filter=expiring" className={`px-4 py-2 rounded-full border text-sm font-bold transition-colors ${getFilterStyle("expiring")}`}>Expiring Soon</Link>
      </div>

      <div className="card-surface border border-white/5 rounded-xl overflow-hidden overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-black/40 border-b border-white/5">
              <th className="p-4 text-[var(--text-secondary)] font-medium">Member</th>
              <th className="p-4 text-[var(--text-secondary)] font-medium">Risk Status</th>
              <th className="p-4 text-[var(--text-secondary)] font-medium">Follow-Up</th>
              <th className="p-4 text-[var(--text-secondary)] font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {cases.length === 0 && (
              <tr>
                <td colSpan={4} className="p-8 text-center text-[var(--text-muted)]">No members found for this filter.</td>
              </tr>
            )}
            {cases.map((c: any) => {
              const lastFollowUp = c.followUps[0]
              
              return (
                <tr key={c.id} className="hover:bg-white/5 transition-colors">
                  <td className="p-4">
                    <p className="font-bold">{c.member.name}</p>
                    <p className="text-sm text-[var(--text-muted)]">{c.member.phone}</p>
                    {c.member.assignedTrainer && (
                      <span className="text-xs text-[var(--accent-primary)]">Trainer: {c.member.assignedTrainer}</span>
                    )}
                  </td>
                  <td className="p-4">
                    <div className="flex flex-col gap-1">
                      <span className="chip-warning w-max px-2 py-0.5 rounded text-xs font-bold">{c.riskDays} days absent</span>
                      <span className="text-xs text-[var(--text-muted)]">
                        Expires: {new Date(c.member.memberships[0].expiryDate).toLocaleDateString()}
                      </span>
                    </div>
                  </td>
                  <td className="p-4">
                    {lastFollowUp ? (
                      <div>
                        <p className="text-sm font-medium">{lastFollowUp.outcome}</p>
                        <p className="text-xs text-[var(--text-muted)]">{new Date(lastFollowUp.timestamp).toLocaleDateString()}</p>
                      </div>
                    ) : (
                      <span className="text-xs text-[var(--text-muted)] italic">No contact yet</span>
                    )}
                  </td>
                  <td className="p-4">
                    <div className="flex items-center justify-end gap-2">
                      <a href={`https://wa.me/${c.member.phone}`} target="_blank" rel="noreferrer" className="btn-secondary px-3 py-1 text-xs">
                        WhatsApp
                      </a>
                      <a href={`tel:${c.member.phone}`} className="btn-secondary px-3 py-1 text-xs">
                        Call
                      </a>
                      <button onClick={() => setSelectedCaseId(c.id)} className="btn-primary px-3 py-1 text-xs whitespace-nowrap">
                        Mark Outcome
                      </button>
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {selectedCaseId && (
        <FollowUpModal caseId={selectedCaseId} onClose={() => setSelectedCaseId(null)} />
      )}
    </div>
  )
}
