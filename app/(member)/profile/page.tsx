import { auth } from "@/auth"
import { db } from "@/lib/db"
import { redirect, notFound } from "next/navigation"
import { StreakWidget } from "./streak-widget"
import { RenewalBanner } from "./renewal-banner"

export default async function MemberProfilePage() {
  const session = await auth()
  if (!session?.user?.memberId) {
    redirect("/login")
  }

  const member = await db.member.findUnique({
    where: { id: session.user.memberId },
    include: {
      memberships: {
        where: {
          status: { in: ["ACTIVE", "FROZEN", "PENDING"] }
        },
        include: { plan: true }
      },
      streaks: true
    }
  })

  if (!member) {
    return notFound()
  }

  const activeMembership = member.memberships.find(m => m.status === "ACTIVE" || m.status === "FROZEN") || member.memberships[0]
  const streak = member.streaks[0]

  const defaultStreak = {
    currentValue: 0,
    bestValue: 0,
    ruleType: "VISIT_STREAK",
    target: 4
  }
  const displayStreak = streak || defaultStreak

  return (
    <div className="max-w-3xl mx-auto space-y-6 p-4 md:p-8">
      <h1 className="text-3xl font-bold font-heading text-[var(--accent-primary)]">My Profile</h1>

      {activeMembership && (
        <RenewalBanner 
          expiryDate={activeMembership.expiryDate} 
          isActive={activeMembership.status === "ACTIVE"} 
        />
      )}

      <StreakWidget 
        currentValue={displayStreak.currentValue}
        bestValue={displayStreak.bestValue}
        ruleType={displayStreak.ruleType}
        target={displayStreak.target}
        hasConsent={member.streakNotificationConsent}
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="card-surface p-6 rounded-xl border border-white/5 space-y-4">
          <h3 className="text-xl font-bold border-b border-white/10 pb-2">Details</h3>
          <p><span className="text-[var(--text-muted)] w-24 inline-block">Name:</span> {member.name}</p>
          <p><span className="text-[var(--text-muted)] w-24 inline-block">Phone:</span> {member.phone}</p>
          <p><span className="text-[var(--text-muted)] w-24 inline-block">Trainer:</span> {member.assignedTrainer || "None"}</p>
          <p><span className="text-[var(--text-muted)] w-24 inline-block">Joined:</span> {member.createdAt.toLocaleDateString()}</p>
        </div>

        <div className="card-surface p-6 rounded-xl border border-[var(--accent-primary)] shadow-[0_0_15px_rgba(228,20,122,0.1)] space-y-4 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-[var(--accent-primary)] opacity-10 blur-3xl pointer-events-none rounded-full" />
          
          <h3 className="text-xl font-bold border-b border-white/10 pb-2 relative z-10">Membership Status</h3>
          
          {activeMembership ? (
            <div className="space-y-4 relative z-10">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-2xl font-bold">{activeMembership.plan.name}</p>
                  <p className="text-[var(--text-muted)]">Valid until: <span className="text-white">{activeMembership.expiryDate.toLocaleDateString()}</span></p>
                </div>
                <div>
                  {activeMembership.status === "ACTIVE" && <span className="chip-active px-3 py-1 rounded-full text-sm font-bold">Active</span>}
                  {activeMembership.status === "FROZEN" && <span className="chip-warning px-3 py-1 rounded-full text-sm font-bold">Frozen</span>}
                  {activeMembership.status === "PENDING" && <span className="chip-pending px-3 py-1 rounded-full text-sm font-bold">Pending</span>}
                </div>
              </div>

              {activeMembership.status === "FROZEN" && activeMembership.freezeEnd && (
                <div className="p-3 bg-blue-500/10 border border-blue-500/20 rounded-lg text-sm text-blue-200">
                  Your membership is paused until <strong>{activeMembership.freezeEnd.toLocaleDateString()}</strong>.
                </div>
              )}
              
              <p className="text-xs text-[var(--text-muted)] mt-4 pt-4 border-t border-white/5">
                To freeze, resume, or cancel your membership, please visit the front desk.
              </p>
            </div>
          ) : (
            <div className="text-center py-6 text-[var(--text-muted)] relative z-10">
              <p className="mb-2">You don't have an active membership plan.</p>
              <p className="text-sm">Please visit the front desk to purchase or renew a plan.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
