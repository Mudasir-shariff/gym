"use client"

import { useState } from "react"
import { assignMembership, freezeMembership, resumeMembership, cancelMembership } from "@/app/actions/memberships"
import { Plan } from "@prisma/client"

export function AssignMembershipForm({ memberId, plans }: { memberId: string, plans: Plan[] }) {
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setIsLoading(true)
    setError(null)
    const formData = new FormData(e.currentTarget)
    const res = await assignMembership(formData)
    if (!res.ok) setError(res.error!)
    setIsLoading(false)
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && <div className="text-red-400 text-sm">{error}</div>}
      <input type="hidden" name="memberId" value={memberId} />
      <select name="planId" className="w-full bg-[var(--bg-base)] border border-white/10 rounded-lg p-2 text-white">
        {plans.map(p => <option key={p.id} value={p.id}>{p.name} - {p.durationMonths} Months</option>)}
      </select>
      <button type="submit" disabled={isLoading} className="w-full py-2 bg-[var(--accent-success)] text-black font-bold rounded-lg disabled:opacity-50">
        {isLoading ? "Assigning..." : "Assign Plan"}
      </button>
    </form>
  )
}

export function FreezeForm({ membershipId }: { membershipId: string }) {
  const [isOpen, setIsOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(false)

  if (!isOpen) return <button onClick={() => setIsOpen(true)} className="px-3 py-1 bg-blue-500/20 text-blue-400 rounded-lg text-sm">Freeze</button>

  return (
    <form onSubmit={async (e) => {
      e.preventDefault()
      setIsLoading(true)
      const res = await freezeMembership(new FormData(e.currentTarget))
      setIsLoading(false)
      if (res.ok) setIsOpen(false)
    }} className="mt-4 p-4 border border-blue-500/30 rounded-lg space-y-3">
      <input type="hidden" name="membershipId" value={membershipId} />
      <select name="freezeReason" required className="w-full bg-[var(--bg-base)] border border-white/10 rounded-lg p-2 text-sm">
        <option value="">Select Reason...</option>
        <option value="MEDICAL">Medical</option>
        <option value="TRAVEL">Travel</option>
        <option value="APPROVED_BREAK">Approved Break</option>
      </select>
      <input type="date" name="freezeEnd" required className="w-full bg-[var(--bg-base)] border border-white/10 rounded-lg p-2 text-sm [color-scheme:dark]" />
      <div className="flex gap-2">
        <button type="button" onClick={() => setIsOpen(false)} className="flex-1 py-1 text-sm text-[var(--text-muted)]">Cancel</button>
        <button type="submit" disabled={isLoading} className="flex-1 py-1 text-sm bg-blue-500 text-white rounded-lg disabled:opacity-50">Confirm Freeze</button>
      </div>
    </form>
  )
}

export function ResumeButton({ membershipId }: { membershipId: string }) {
  const [isLoading, setIsLoading] = useState(false)
  return (
    <button 
      disabled={isLoading}
      onClick={async () => {
        setIsLoading(true)
        await resumeMembership(membershipId)
        setIsLoading(false)
      }} 
      className="px-3 py-1 bg-green-500/20 text-green-400 rounded-lg text-sm disabled:opacity-50"
    >
      {isLoading ? "..." : "Resume"}
    </button>
  )
}

export function CancelForm({ membershipId }: { membershipId: string }) {
  const [isOpen, setIsOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(false)

  if (!isOpen) return <button onClick={() => setIsOpen(true)} className="px-3 py-1 bg-red-500/20 text-red-400 rounded-lg text-sm">Cancel</button>

  return (
    <form onSubmit={async (e) => {
      e.preventDefault()
      setIsLoading(true)
      const res = await cancelMembership(new FormData(e.currentTarget))
      setIsLoading(false)
      if (res.ok) setIsOpen(false)
    }} className="mt-4 p-4 border border-red-500/30 rounded-lg space-y-3">
      <input type="hidden" name="membershipId" value={membershipId} />
      <input type="text" name="cancelReason" required placeholder="Reason for cancellation..." className="w-full bg-[var(--bg-base)] border border-white/10 rounded-lg p-2 text-sm" />
      <div className="flex gap-2">
        <button type="button" onClick={() => setIsOpen(false)} className="flex-1 py-1 text-sm text-[var(--text-muted)]">Abort</button>
        <button type="submit" disabled={isLoading} className="flex-1 py-1 text-sm bg-red-500 text-white rounded-lg disabled:opacity-50">Confirm Cancel</button>
      </div>
    </form>
  )
}
