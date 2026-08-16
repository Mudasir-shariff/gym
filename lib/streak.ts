import { db } from "@/lib/db"
import { StreakRuleType } from "@prisma/client"

export async function processStreakForMember(memberId: string, checkInDate: Date) {
  const settings = await db.settings.findFirst()
  const ruleType = settings?.defaultStreakRuleType || "VISIT_STREAK"
  const target = settings?.defaultStreakTarget || 4

  let streak = await db.streak.findUnique({
    where: { memberId_ruleType: { memberId, ruleType } }
  })

  if (!streak) {
    streak = await db.streak.create({
      data: {
        memberId,
        ruleType,
        target,
        currentValue: 0,
        bestValue: 0,
        lastUpdatedAt: new Date(checkInDate.getTime() - 7 * 24 * 60 * 60 * 1000) // fake old date to ensure increment on first scan
      }
    })
  }

  const lastUpdate = streak.lastUpdatedAt

  const getStartOfDay = (d: Date) => {
    const date = new Date(d)
    date.setHours(0, 0, 0, 0)
    return date
  }

  const startCheckIn = getStartOfDay(checkInDate)
  const startLastUpdate = getStartOfDay(lastUpdate)
  const diffDays = Math.round((startCheckIn.getTime() - startLastUpdate.getTime()) / (1000 * 60 * 60 * 24))

  // Prevent multiple increments on the same day
  if (diffDays <= 0) {
    console.log(`[Streak Engine] Same day or prior date scan, ignoring streak increment.`)
    return
  }

  let newCurrentValue = streak.currentValue
  let isBroken = false

  if (ruleType === "VISIT_STREAK") {
    // Grace period of 2 days. If diff is > 2, streak breaks UNLESS covered by a frozen membership.
    if (diffDays > 2) {
      // Check if they had a frozen membership covering this gap
      const frozenMships = await db.membership.findMany({
        where: {
          memberId,
          status: "ACTIVE", // They are active now, but were they frozen? Our model tracks freezeStart/freezeEnd.
          freezeStart: { not: null },
          freezeEnd: { not: null }
        }
      })

      // If any freeze period overlaps with the gap, we forgive the streak break.
      // For simplicity, if they have any freeze ending between lastUpdate and now, forgive.
      const wasFrozen = frozenMships.some(m => m.freezeEnd! > lastUpdate && m.freezeEnd! <= checkInDate)
      
      if (!wasFrozen) {
        isBroken = true
      }
    }

    if (isBroken) {
      newCurrentValue = 1
    } else {
      newCurrentValue += 1
    }
  } else if (ruleType === "WEEKLY_GOAL") {
    // Reset on Sunday (0) or if diff is >= 7.
    // For simplicity, we just check if it's the same calendar week.
    // getWeek calculation:
    const getWeek = (d: Date) => {
      const date = new Date(d.getTime())
      date.setHours(0, 0, 0, 0)
      date.setDate(date.getDate() + 3 - (date.getDay() + 6) % 7)
      const week1 = new Date(date.getFullYear(), 0, 4)
      return 1 + Math.round(((date.getTime() - week1.getTime()) / 86400000 - 3 + (week1.getDay() + 6) % 7) / 7)
    }

    if (getWeek(checkInDate) === getWeek(lastUpdate) && checkInDate.getFullYear() === lastUpdate.getFullYear()) {
      newCurrentValue += 1
    } else {
      newCurrentValue = 1
    }
  } else if (ruleType === "CALENDAR_STREAK") {
    if (diffDays === 1) {
      newCurrentValue += 1
    } else if (diffDays > 1) {
      newCurrentValue = 1
    }
  }

  const bestValue = Math.max(streak.bestValue, newCurrentValue)

  await db.streak.update({
    where: { id: streak.id },
    data: {
      currentValue: newCurrentValue,
      bestValue,
      lastUpdatedAt: checkInDate
    }
  })

  console.log(`[Streak Engine] Updated streak for member ${memberId}. Current: ${newCurrentValue}, Best: ${bestValue}`)
}
