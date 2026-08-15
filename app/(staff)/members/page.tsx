import { db } from "@/lib/db"
import { MemberForm } from "./member-components"
import Link from "next/link"
import { auth } from "@/auth"

export default async function MembersPage({
  searchParams
}: {
  searchParams: Promise<{ q?: string, filter?: string }>
}) {
  const params = await searchParams
  const q = params.q || ""
  const filter = params.filter

  const now = new Date()
  const sevenDaysFromNow = new Date()
  sevenDaysFromNow.setDate(now.getDate() + 7)

  const baseWhere: any = {
    OR: [
      { name: { contains: q, mode: "insensitive" } },
      { phone: { contains: q } }
    ]
  }

  if (filter === "expiring") {
    baseWhere.memberships = {
      some: {
        status: "ACTIVE",
        expiryDate: { lte: sevenDaysFromNow, gte: now }
      }
    }
  }

  const members = await db.member.findMany({
    where: baseWhere,
    include: {
      memberships: {
        where: { status: "ACTIVE" },
        take: 1
      }
    },
    orderBy: { createdAt: "desc" }
  })

  const session = await auth()

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold font-heading">
            {filter === "expiring" ? "Renewals Due (7 Days)" : "Members"}
          </h2>
          {filter === "expiring" && (
            <Link href="/staff/members" className="text-sm text-blue-400 hover:underline">Clear filter</Link>
          )}
        </div>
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
          {filter && <input type="hidden" name="filter" value={filter} />}
          <button type="submit" className="px-4 py-2 bg-white/10 rounded-lg hover:bg-white/20 transition-colors">Search</button>
        </form>
      </div>

      <div className="space-y-2">
        {members.map((member: any) => {
          const activeMembership = member.memberships[0]
          return (
            <Link 
              key={member.id} 
              href={session?.user?.role === "OWNER" ? `/owner/members/${member.id}` : `/staff/members/${member.id}`} 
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
