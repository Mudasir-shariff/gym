"use client"

import { useState } from "react"
import { createMember } from "@/app/actions/members"

export function MemberForm() {
  const [isOpen, setIsOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setIsLoading(true)
    setError(null)
    
    const formData = new FormData(e.currentTarget)
    const res = await createMember(formData)
    
    if (!res.ok) {
      setError(res.error!)
      setIsLoading(false)
      return
    }
    
    setIsOpen(false)
    setIsLoading(false)
  }

  if (!isOpen) {
    return (
      <button 
        onClick={() => setIsOpen(true)}
        className="px-4 py-2 bg-[var(--accent-primary)] text-white rounded-lg font-semibold hover:opacity-90"
      >
        + Add Member
      </button>
    )
  }

  return (
    <div className="card-surface p-6 rounded-xl border border-white/5 space-y-4 mb-6">
      <h3 className="text-xl font-bold">New Member</h3>
      
      {error && <div className="text-red-400 text-sm p-3 bg-red-400/10 rounded-lg">{error}</div>}
      
      <form onSubmit={handleSubmit} className="space-y-4 max-w-xl">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm text-[var(--text-secondary)] mb-1">Full Name</label>
            <input name="name" required className="w-full bg-[var(--bg-base)] border border-white/10 rounded-lg p-2 text-white" placeholder="e.g. John Doe" />
          </div>
          <div>
            <label className="block text-sm text-[var(--text-secondary)] mb-1">Phone Number</label>
            <input type="tel" name="phone" required className="w-full bg-[var(--bg-base)] border border-white/10 rounded-lg p-2 text-white" placeholder="e.g. +91 98765 43210" />
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-4">
          <button type="button" onClick={() => setIsOpen(false)} className="px-4 py-2 rounded-lg border border-white/10 text-[var(--text-muted)] hover:text-white">Cancel</button>
          <button type="submit" disabled={isLoading} className="px-4 py-2 rounded-lg bg-[var(--accent-success)] text-black font-semibold hover:opacity-90 disabled:opacity-50">
            {isLoading ? "Saving..." : "Save Member"}
          </button>
        </div>
      </form>
    </div>
  )
}
