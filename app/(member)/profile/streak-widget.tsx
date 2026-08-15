"use client"

import { useState } from "react"
import { toggleStreakNotificationConsent } from "@/app/actions/member"

export function StreakWidget({ 
  currentValue, 
  bestValue, 
  ruleType, 
  target,
  hasConsent
}: { 
  currentValue: number
  bestValue: number
  ruleType: string
  target: number
  hasConsent: boolean
}) {
  const [consent, setConsent] = useState(hasConsent)
  const [isUpdating, setIsUpdating] = useState(false)

  const handleToggle = async () => {
    setIsUpdating(true)
    const newConsent = !consent
    setConsent(newConsent) // optimistic update
    try {
      await toggleStreakNotificationConsent(newConsent)
    } catch (err) {
      console.error(err)
      setConsent(!newConsent) // revert
      alert("Failed to update preference")
    } finally {
      setIsUpdating(false)
    }
  }

  let title = "Your Streak"
  let description = "Keep up the great work!"
  
  if (ruleType === "VISIT_STREAK") {
    title = "Workout Streak"
    description = "Consecutive visits without missing your rhythm!"
  } else if (ruleType === "WEEKLY_GOAL") {
    title = "Weekly Goal"
    description = `Aiming for ${target} visits this week.`
  } else if (ruleType === "CALENDAR_STREAK") {
    title = "Calendar Challenge"
    description = "A workout every single day. You're crushing it!"
  }

  return (
    <div className="card-surface p-6 rounded-xl border border-white/5 flex flex-col md:flex-row gap-6 justify-between items-start md:items-center">
      <div className="flex gap-4 items-center">
        <div className="bg-orange-500/10 text-orange-500 w-16 h-16 rounded-2xl flex items-center justify-center text-3xl shrink-0">
          🔥
        </div>
        <div>
          <h2 className="text-xl font-bold">{title}</h2>
          <p className="text-sm text-[var(--text-muted)]">{description}</p>
          <div className="flex items-center gap-4 mt-2">
            <div className="flex items-baseline gap-1">
              <span className="text-3xl font-black text-[var(--accent-primary)]">{currentValue}</span>
              <span className="text-xs text-[var(--text-secondary)] font-bold uppercase tracking-wider">Current</span>
            </div>
            <div className="flex items-baseline gap-1">
              <span className="text-3xl font-black text-white/50">{bestValue}</span>
              <span className="text-xs text-[var(--text-secondary)] font-bold uppercase tracking-wider">Best</span>
            </div>
          </div>
        </div>
      </div>
      
      <div className="bg-black/30 p-3 rounded-lg border border-white/5 flex flex-col gap-2 w-full md:w-auto">
        <p className="text-xs font-medium text-[var(--text-secondary)] uppercase tracking-wider">Motivational Nudges</p>
        <label className="flex items-center gap-2 cursor-pointer">
          <input 
            type="checkbox" 
            checked={consent} 
            onChange={handleToggle}
            disabled={isUpdating}
            className="accent-[var(--accent-primary)] w-4 h-4 cursor-pointer"
          />
          <span className="text-sm text-[var(--text-muted)] select-none">Send me streak reminders via WhatsApp</span>
        </label>
      </div>
    </div>
  )
}
