import { db } from "@/lib/db"

/**
 * Hook triggered after a member successfully checks in (via QR or Staff Assisted).
 * This acts as an extension point for Spec 05 (No-Show Resolution) and Spec 06 (Streak Engine).
 */
export async function onValidCheckIn(memberId: string) {
  // Spec 05: Auto-resolve any OPEN/CONTACTED/FOLLOW_UP_DUE NoShowCase
  const activeCases = await db.noShowCase.findMany({
    where: {
      memberId,
      status: { in: ["OPEN", "CONTACTED", "FOLLOW_UP_DUE"] }
    }
  })

  for (const noShowCase of activeCases) {
    await db.noShowCase.update({
      where: { id: noShowCase.id },
      data: { status: "RETURNED" }
    })

    // Log the auto-resolution
    await db.followUp.create({
      data: {
        caseId: noShowCase.id,
        channel: "SYSTEM",
        outcome: "WILL_RETURN",
        notes: "Auto-resolved via check-in",
        staffActorId: "SYSTEM"
      }
    })
    console.log(`[Hooks] Auto-resolved NoShowCase ${noShowCase.id} for member ${memberId}`)
  }

  // Spec 06: Update streak tracking metrics
  const { processStreakForMember } = await import("./streak")
  await processStreakForMember(memberId, new Date())

  console.log(`[Hooks] onValidCheckIn triggered for member: ${memberId}`)
}
