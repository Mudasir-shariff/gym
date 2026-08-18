import { db } from "@/lib/db"
import { RedListViewClient } from "./redlist-view-client"
import { triggerRedlistScanFormAction } from "@/app/actions/redlist"

export async function RedListView({ searchParams }: { searchParams: { filter?: string } }) {
  const filter = searchParams.filter || "all"

  let daysFilter = {}
  let membershipFilter = {}

  if (filter === "10-14") daysFilter = { gte: 10, lte: 14 }
  else if (filter === "15-21") daysFilter = { gte: 15, lte: 21 }
  else if (filter === "22+") daysFilter = { gte: 22 }
  
  if (filter === "expiring") {
    // expiring within 7 days
    const nextWeek = new Date()
    nextWeek.setDate(nextWeek.getDate() + 7)
    membershipFilter = {
      memberships: {
        some: {
          status: "ACTIVE",
          expiryDate: { lte: nextWeek }
        }
      }
    }
  }

  const cases = await db.noShowCase.findMany({
    where: {
      status: { in: ["OPEN", "CONTACTED", "FOLLOW_UP_DUE"] },
      ...(Object.keys(daysFilter).length > 0 ? { riskDays: daysFilter } : {}),
      ...(Object.keys(membershipFilter).length > 0 ? { member: membershipFilter } : {})
    },
    include: {
      member: {
        include: {
          memberships: {
            where: { status: "ACTIVE" },
            take: 1
          }
        }
      },
      followUps: {
        orderBy: { timestamp: "desc" },
        take: 1
      }
    },
    orderBy: { riskDays: "desc" }
  })

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-end">
        <div>
          <h2 className="text-3xl font-bold font-heading text-[var(--accent-primary)]">Red-List</h2>
          <p className="text-[var(--text-muted)]">Members at risk of dropping out.</p>
        </div>
        
        <form action={triggerRedlistScanFormAction}>
          <button type="submit" className="btn-secondary border-[var(--accent-primary)] text-[var(--accent-primary)]">
            Run Scan Now
          </button>
        </form>
      </div>

      {/* Serialize dates for client component */}
      <RedListViewClient cases={JSON.parse(JSON.stringify(cases))} filter={filter} />
    </div>
  )
}
