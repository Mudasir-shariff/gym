import { db } from "@/lib/db"
import { MemberForm } from "./member-components"
import Link from "next/link"

export default async function MembersPage({
  searchParams
}: {
  searchParams: { q?: string }
}) {
  const q = searchParams.q || ""

  const members = await db.member.findMany({
    where: {
      OR: [
        { name: { contains: q, mode: "insensitive" } },
        { phone: { contains: q } }
      ]
    },
    include: {
      memberships: {
        where: { status: "ACTIVE" },
        take: 1
      }
    },
    orderBy: { createdAt: "desc" }
  })

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold font-heading">Members</h2>
        <MemberForm />
      </div>

      <div className="card-surface p-4 rounded-xl border border-white/5">
        <form className="flex gap-2">
          <input 
            type="text" 
            name="q" 
            defaultValue={q}
            placeholder="Search by name or phone..." 
            className="flex-1 bg-[var(--bg-base)] border border-white/10 rounded-lg p-2 text-white" 
          />
          <button type="submit" className="px-4 py-2 bg-white/10 rounded-lg hover:bg-white/20 transition-colors">Search</button>
        </form>
      </div>

      <div className="space-y-2">
        {members.map((member: any) => {
          const activeMembership = member.memberships[0]
          return (
            <Link 
              key={member.id} 
              href={`/members/${member.id}`} 
              className="block card-surface p-4 rounded-xl border border-white/5 hover:border-white/20 transition-colors"
            >
              <div className="flex justify-between items-center">
                <div>
                  <h3 className="font-bold text-lg">{member.name}</h3>
                  <p className="text-sm text-[var(--text-muted)]">{member.phone}</p>
                </div>
                <div>
                  {activeMembership ? (
                    <span className="chip-active px-3 py-1 rounded-full text-sm">Active</span>
                  ) : (
                    <span className="chip-muted px-3 py-1 rounded-full text-sm">No Active Plan</span>
                  )}
                </div>
              </div>
            </Link>
          )
        })}
        {members.length === 0 && (
          <div className="p-8 text-center text-[var(--text-muted)] border border-dashed border-white/10 rounded-xl">
            No members found.
          </div>
        )}
      </div>
    </div>
  )
}
