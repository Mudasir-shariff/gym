"use client"

import { useState } from "react"
import { markFollowUpOutcomeAction } from "@/app/actions/redlist"
import { FollowUpOutcome } from "@prisma/client"

export function FollowUpModal({ caseId, onClose }: { caseId: string, onClose: () => void }) {
  const [outcome, setOutcome] = useState<FollowUpOutcome | "">("")
  const [channel, setChannel] = useState<string>("PHONE")
  const [notes, setNotes] = useState("")
  const [nextActionDate, setNextActionDate] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!outcome) return

    setIsSubmitting(true)
    try {
      await markFollowUpOutcomeAction({
        caseId,
        outcome: outcome as FollowUpOutcome,
        channel,
        notes,
        nextActionDate: nextActionDate || undefined
      })
      onClose()
    } catch (err) {
      console.error(err)
      alert("Failed to save outcome")
    } finally {
      setIsSubmitting(false)
    }
  }

  const needsNextAction = ["WILL_RETURN", "INJURED", "TRAVELLING", "TIMING_ISSUE", "UNHAPPY", "NO_RESPONSE"].includes(outcome)

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-[var(--bg-surface)] border border-white/10 rounded-2xl p-6 w-full max-w-md shadow-2xl">
        <h3 className="text-xl font-bold mb-4">Log Follow-up</h3>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm text-[var(--text-secondary)] mb-1">Channel</label>
            <select 
              value={channel} 
              onChange={e => setChannel(e.target.value)}
              className="w-full bg-black/50 border border-white/10 rounded-lg px-3 py-2 outline-none focus:border-[var(--accent-primary)]"
            >
              <option value="PHONE">Phone Call</option>
              <option value="WHATSAPP">WhatsApp</option>
              <option value="IN_PERSON">In Person</option>
            </select>
          </div>

          <div>
            <label className="block text-sm text-[var(--text-secondary)] mb-1">Outcome *</label>
            <select 
              required
              value={outcome} 
              onChange={e => setOutcome(e.target.value as FollowUpOutcome)}
              className="w-full bg-black/50 border border-white/10 rounded-lg px-3 py-2 outline-none focus:border-[var(--accent-primary)]"
            >
              <option value="">Select Outcome...</option>
              <option value="WILL_RETURN">Will Return</option>
              <option value="INJURED">Injured / Medical</option>
              <option value="TRAVELLING">Travelling</option>
              <option value="TIMING_ISSUE">Timing Issue</option>
              <option value="UNHAPPY">Unhappy with Service</option>
              <option value="NO_RESPONSE">No Response</option>
              <option value="CANCELLED">Wants to Cancel</option>
            </select>
          </div>

          {needsNextAction && (
            <div>
              <label className="block text-sm text-[var(--text-secondary)] mb-1">Next Action Date *</label>
              <input 
                type="date"
                required
                value={nextActionDate}
                onChange={e => setNextActionDate(e.target.value)}
                className="w-full bg-black/50 border border-white/10 rounded-lg px-3 py-2 outline-none focus:border-[var(--accent-primary)]"
              />
            </div>
          )}

          <div>
            <label className="block text-sm text-[var(--text-secondary)] mb-1">Notes (Optional)</label>
            <textarea 
              value={notes}
              onChange={e => setNotes(e.target.value)}
              rows={3}
              className="w-full bg-black/50 border border-white/10 rounded-lg px-3 py-2 outline-none focus:border-[var(--accent-primary)] resize-none"
              placeholder="e.g., Member said they will be back next Monday..."
            />
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-white/10">
            <button type="button" onClick={onClose} className="px-4 py-2 text-[var(--text-muted)] hover:text-white transition-colors">
              Cancel
            </button>
            <button type="submit" disabled={isSubmitting} className="btn-primary">
              {isSubmitting ? "Saving..." : "Save Outcome"}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
