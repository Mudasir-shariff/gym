import { db } from "@/lib/db"
import { notFound } from "next/navigation"
import Link from "next/link"
import { AssignMembershipForm, FreezeForm, ResumeButton, CancelForm } from "./membership-components"
import { AttendanceHistory } from "./attendance-history"
import { auth } from "@/auth"
import { OwnerControls } from "./owner-controls"

export default async function MemberProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session) notFound()
  const role = session.user.role

  const { id } = await params

  const member = await db.member.findUnique({
    where: { id },
    include: {
      memberships: {
        include: { plan: true },
        orderBy: { createdAt: "desc" },
      }
    }
  })

  if (!member) notFound()

  const activeMembership = member.memberships.find((m: any) => ["ACTIVE", "FROZEN", "PENDING"].includes(m.status))
  const pastMemberships = member.memberships.filter((m: any) => m.id !== activeMembership?.id)
  
  const auditLogs = await db.auditLog.findMany({
    where: { recordId: { in: member.memberships.map((m: any) => m.id) } },
    orderBy: { timestamp: "desc" }
  })

  const availablePlans = await db.plan.findMany({ where: { active: true } })
  const availableAddOns = await db.addOn.findMany({ where: { active: true } })

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="flex items-center gap-4">
        <Link href="/members" className="text-[var(--text-muted)] hover:text-white">← Back</Link>
        <h2 className="text-2xl font-bold">{member.name}</h2>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <div className="space-y-6">
          <div className="card-surface p-6 rounded-xl border border-white/5">
            <h3 className="text-[var(--text-secondary)] text-sm mb-4">PROFILE</h3>
            <div className="space-y-2">
              <p><span className="text-[var(--text-muted)] w-24 inline-block">Phone:</span> {member.phone}</p>
              <p><span className="text-[var(--text-muted)] w-24 inline-block">Joined:</span> {member.createdAt.toLocaleDateString()}</p>
              <p><span className="text-[var(--text-muted)] w-24 inline-block">Trainer:</span> {member.assignedTrainer || "None"}</p>
            </div>
          </div>

          <div className="card-surface p-6 rounded-xl border border-white/5">
            <h3 className="text-[var(--text-secondary)] text-sm mb-4">OWNER / STAFF CONTROLS</h3>
            <OwnerControls member={member} plans={availablePlans} addOns={availableAddOns} role={role} />
          </div>

          <div className="card-surface p-6 rounded-xl border border-white/5">
            <h3 className="text-[var(--text-secondary)] text-sm mb-4">CURRENT MEMBERSHIP</h3>
            
            {activeMembership ? (
              <div>
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <p className="font-bold text-lg">{activeMembership.plan.name}</p>
                    <p className="text-sm text-[var(--text-muted)]">
                      Expires: {activeMembership.expiryDate.toLocaleDateString()}
                    </p>
                  </div>
                  <div>
                    {activeMembership.status === "ACTIVE" && <span className="chip-active px-2 py-1 rounded-full text-xs">Active</span>}
                    {activeMembership.status === "FROZEN" && <span className="chip-warning px-2 py-1 rounded-full text-xs">Frozen</span>}
                    {activeMembership.status === "PENDING" && <span className="chip-pending px-2 py-1 rounded-full text-xs">Pending</span>}
                  </div>
                </div>

                {activeMembership.status === "FROZEN" && (
                  <div className="mb-4 p-3 bg-blue-500/10 border border-blue-500/20 rounded-lg text-sm text-blue-200">
                    <p><strong>Frozen Reason:</strong> {activeMembership.freezeReason}</p>
                    <p><strong>Expected Return:</strong> {activeMembership.freezeEnd?.toLocaleDateString()}</p>
                  </div>
                )}

                <div className="flex flex-wrap gap-2 pt-4 border-t border-white/5">
                  {activeMembership.status === "ACTIVE" && <FreezeForm membershipId={activeMembership.id} />}
                  {activeMembership.status === "FROZEN" && <ResumeButton membershipId={activeMembership.id} />}
                  <CancelForm membershipId={activeMembership.id} />
                </div>
              </div>
            ) : (
              <div>
                <p className="text-[var(--text-muted)] mb-4">No active membership.</p>
                {availablePlans.length > 0 ? (
                  <AssignMembershipForm memberId={member.id} plans={availablePlans} />
                ) : (
                  <p className="text-sm text-yellow-400">No active plans available to assign. Please ask owner to create one.</p>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="space-y-6">
          <div className="card-surface p-6 rounded-xl border border-white/5">
            <h3 className="text-[var(--text-secondary)] text-sm mb-4">AUDIT HISTORY</h3>
            {auditLogs.length > 0 ? (
              <div className="space-y-4">
                {auditLogs.map((log: any) => (
                  <div key={log.id} className="text-sm border-l-2 border-white/10 pl-3 py-1">
                    <p className="text-[var(--text-muted)] text-xs mb-1">
                      {log.timestamp.toLocaleString()} • {log.actor === 'system' ? 'System' : 'Staff/Owner'}
                    </p>
                    <p className="font-mono text-[var(--accent-primary)]">{log.action}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-[var(--text-muted)] text-sm">No recorded actions.</p>
            )}
          </div>

          <div className="card-surface p-6 rounded-xl border border-white/5">
            <h3 className="text-[var(--text-secondary)] text-sm mb-4">ATTENDANCE HISTORY</h3>
            <AttendanceHistory memberId={member.id} />
          </div>
        </div>
      </div>
    </div>
  )
}
