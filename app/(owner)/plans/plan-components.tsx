"use client"

import { useState } from "react"
import { createPlan, togglePlanStatus } from "@/app/actions/plans"

export function PlanForm() {
  const [isOpen, setIsOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setIsLoading(true)
    setError(null)
    
    const formData = new FormData(e.currentTarget)
    const res = await createPlan(formData)
    
    if (!res.ok) {
      setError(res.error!)
      setIsLoading(false)
      return
    }
    
    setIsOpen(false)
    setIsLoading(false)
    // Next.js will revalidate path via the server action
  }

  if (!isOpen) {
    return (
      <button 
        onClick={() => setIsOpen(true)}
        className="px-4 py-2 bg-[var(--accent-primary)] text-white rounded-lg font-semibold hover:opacity-90"
      >
        + Create New Plan
      </button>
    )
  }

  return (
    <div className="card-surface p-6 rounded-xl border border-white/5 space-y-4 max-w-xl">
      <h3 className="text-xl font-bold">New Plan</h3>
      
      {error && <div className="text-red-400 text-sm p-3 bg-red-400/10 rounded-lg">{error}</div>}
      
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm text-[var(--text-secondary)] mb-1">Plan Name</label>
          <input name="name" required className="w-full bg-[var(--bg-base)] border border-white/10 rounded-lg p-2 text-white" placeholder="e.g. Student Yearly" />
        </div>
        
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm text-[var(--text-secondary)] mb-1">Duration (Months)</label>
            <input type="number" min="1" name="durationMonths" required className="w-full bg-[var(--bg-base)] border border-white/10 rounded-lg p-2 text-white" placeholder="12" />
          </div>
          <div>
            <label className="block text-sm text-[var(--text-secondary)] mb-1">Base Price (Paise)</label>
            <input type="number" min="0" name="basePricePaise" required className="w-full bg-[var(--bg-base)] border border-white/10 rounded-lg p-2 text-white tabular-nums" placeholder="100000" />
            <p className="text-xs text-[var(--text-muted)] mt-1">1 INR = 100 Paise</p>
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-4">
          <button type="button" onClick={() => setIsOpen(false)} className="px-4 py-2 rounded-lg border border-white/10 text-[var(--text-muted)] hover:text-white">Cancel</button>
          <button type="submit" disabled={isLoading} className="px-4 py-2 rounded-lg bg-[var(--accent-success)] text-black font-semibold hover:opacity-90 disabled:opacity-50">
            {isLoading ? "Saving..." : "Save Plan"}
          </button>
        </div>
      </form>
    </div>
  )
}

export function PlanToggle({ planId, isActive }: { planId: string, isActive: boolean }) {
  const [isLoading, setIsLoading] = useState(false)
  
  return (
    <button
      disabled={isLoading}
      onClick={async () => {
        setIsLoading(true)
        await togglePlanStatus(planId, isActive)
        setIsLoading(false)
      }}
      className={`px-3 py-1 text-sm rounded-lg transition-colors border ${
        isActive 
          ? "border-[var(--status-danger)] text-[var(--status-danger)] hover:bg-[var(--status-danger)] hover:text-white"
          : "border-[var(--accent-success)] text-[var(--accent-success)] hover:bg-[var(--accent-success)] hover:text-black"
      }`}
    >
      {isLoading ? "..." : isActive ? "Deactivate" : "Activate"}
    </button>
  )
}
