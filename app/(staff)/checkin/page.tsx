import { db } from "@/lib/db"
import { assistedCheckInAction } from "@/app/actions/attendance"
import { redirect } from "next/navigation"

export default async function AssistedCheckInPage({ searchParams }: { searchParams: { q?: string } }) {
  const query = searchParams.q || ""
  
  let members: any[] = []
  if (query.length >= 3) {
    members = await db.member.findMany({
      where: {
        OR: [
          { name: { contains: query, mode: "insensitive" } },
          { phone: { contains: query } }
        ]
      },
      include: {
        memberships: {
          where: { status: { in: ["ACTIVE", "FROZEN", "PENDING"] } },
          include: { plan: true }
        }
      },
      take: 5
    })
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex justify-between items-end border-b border-white/10 pb-4">
        <div>
          <h2 className="text-3xl font-bold font-heading text-[var(--accent-primary)]">Assisted Check-in</h2>
          <p className="text-[var(--text-muted)]">Manually check in members who cannot use the QR code.</p>
        </div>
      </div>

      <div className="card-surface p-6 rounded-xl border border-white/5 space-y-6">
        <form className="flex gap-4">
          <input 
            type="text" 
            name="q" 
            defaultValue={query}
            placeholder="Search member by name or phone (min 3 chars)..." 
            className="flex-1 bg-black/50 border border-white/10 rounded-lg px-4 py-2 focus:border-[var(--accent-primary)] outline-none"
          />
          <button type="submit" className="btn-primary">Search</button>
        </form>

        {query.length > 0 && query.length < 3 && (
          <p className="text-[var(--text-muted)] text-sm">Please enter at least 3 characters.</p>
        )}

        {query.length >= 3 && members.length === 0 && (
          <p className="text-[var(--text-muted)] py-4 text-center">No members found.</p>
        )}

        {members.length > 0 && (
          <div className="space-y-4">
            {members.map(member => (
              <div key={member.id} className="bg-black/40 border border-white/5 rounded-xl p-4 space-y-4">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="font-bold text-lg">{member.name}</p>
                    <p className="text-sm text-[var(--text-muted)]">{member.phone}</p>
                  </div>
                  <div>
                    {member.memberships[0]?.status === "ACTIVE" && <span className="chip-active px-2 py-1 rounded text-xs">Active</span>}
                    {member.memberships[0]?.status === "FROZEN" && <span className="chip-warning px-2 py-1 rounded text-xs">Frozen</span>}
                    {!member.memberships[0] && <span className="chip-cancelled px-2 py-1 rounded text-xs">No Plan</span>}
                  </div>
                </div>

                <form action={async (formData) => {
                  "use server"
                  const reason = formData.get("reason") as string
                  await assistedCheckInAction(member.id, reason)
                  redirect("/members/" + member.id) // redirect to their profile to see history
                }} className="flex items-center gap-3 pt-4 border-t border-white/5">
                  <select name="reason" required className="flex-1 bg-black/50 border border-white/10 rounded-lg px-3 py-2 text-sm outline-none focus:border-[var(--accent-primary)]">
                    <option value="">Select reason for assisted check-in...</option>
                    <option value="Forgot Phone">Forgot Phone</option>
                    <option value="Battery Dead">Battery Dead</option>
                    <option value="QR Scanner Not Working">QR Scanner Not Working</option>
                    <option value="Walk-in Guest">Walk-in Guest (Handled Elsewhere)</option>
                    <option value="System Override">System Override</option>
                  </select>
                  <button type="submit" className="btn-primary py-2 px-4">
                    Check In
                  </button>
                </form>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
