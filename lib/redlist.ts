import { db } from "@/lib/db"

/**
 * Computes at-risk members and generates NoShowCase records for them.
 * Excludes any member who does not have an ACTIVE membership.
 */
export async function computeAtRiskMembers() {
  console.log("[RedList Engine] Starting computation...")

  const settings = await db.settings.findFirst()
  const thresholdDays = settings?.noShowThresholdDays || 10

  // 1. Fetch all members with an ACTIVE membership
  const members = await db.member.findMany({
    where: {
      memberships: {
        some: { status: "ACTIVE" }
      }
    },
    include: {
      attendances: {
        orderBy: { checkInAt: "desc" },
        take: 1
      },
      noShowCases: {
        where: {
          status: { in: ["OPEN", "CONTACTED", "FOLLOW_UP_DUE"] }
        }
      }
    }
  })

  const newlyCreated: any[] = []

  const now = new Date()

  for (const member of members) {
    // If they already have an active case, skip creation
    if (member.noShowCases.length > 0) {
      continue
    }

    // Determine reference date (last check-in, or join date if never checked in)
    const lastCheckIn = member.attendances[0]?.checkInAt || member.joinDate
    
    const diffMs = now.getTime() - lastCheckIn.getTime()
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))

    if (diffDays >= thresholdDays) {
      const newCase = await db.noShowCase.create({
        data: {
          memberId: member.id,
          thresholdCrossedDate: new Date(lastCheckIn.getTime() + thresholdDays * 24 * 60 * 60 * 1000),
          riskDays: diffDays,
          status: "OPEN"
        }
      })
      newlyCreated.push(newCase)
    }
  }

  console.log(`[RedList Engine] Created ${newlyCreated.length} new NoShow cases.`)
  return newlyCreated
}
