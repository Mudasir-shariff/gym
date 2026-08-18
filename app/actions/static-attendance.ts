"use server"

import { db } from "@/lib/db"
import { auth } from "@/auth"
import { onValidCheckIn } from "@/lib/hooks"
import { createId } from "@paralleldrive/cuid2"

export async function processStaticQrScanAction() {
  const session = await auth()
  if (!session || session.user.role !== "MEMBER" || !session.user.memberId) {
    return { success: false, reason: "UNAUTHORIZED" }
  }

  const memberId = session.user.memberId

  // Fetch Member & Settings
  const [member, settings] = await Promise.all([
    db.member.findUnique({
      where: { id: memberId },
      include: {
        memberships: {
          where: { status: { in: ["ACTIVE", "FROZEN", "PENDING"] } },
          orderBy: { expiryDate: "desc" }
        }
      }
    }),
    db.settings.findFirst()
  ])

  if (!member) {
    return { success: false, reason: "MEMBER_NOT_FOUND" }
  }

  // Duplicate scan check
  const duplicateWindowMins = settings?.duplicateScanWindowMins || 2
  const cutoffTime = new Date(Date.now() - duplicateWindowMins * 60000)

  const recentAttendance = await db.attendance.findFirst({
    where: {
      memberId,
      checkInAt: { gte: cutoffTime }
    },
    orderBy: { checkInAt: "desc" }
  })

  if (recentAttendance) {
    return { 
      success: true, // Treat as success for UI to say "Already checked in" gracefully
      alreadyCheckedIn: true,
      time: recentAttendance.checkInAt 
    }
  }

  // Validate Membership Status
  const activeMembership = member.memberships[0]
  if (!activeMembership) {
    return { success: false, reason: "NO_ACTIVE_MEMBERSHIP" }
  }

  if (activeMembership.status === "FROZEN") {
    return { success: false, reason: "MEMBERSHIP_FROZEN", date: activeMembership.freezeStart }
  }

  // If expired by date
  const endOfExpiryDay = new Date(activeMembership.expiryDate);
  endOfExpiryDay.setHours(23, 59, 59, 999);
  if (endOfExpiryDay < new Date()) {
    return { success: false, reason: "MEMBERSHIP_EXPIRED", date: activeMembership.expiryDate }
  }

  // Create Attendance Record
  await db.attendance.create({
    data: {
      memberId,
      source: "QR",
      qrSessionId: createId(), // Static scans get a generated ID
      checkInAt: new Date(),
    }
  })

  // Fire async hooks
  await onValidCheckIn(memberId)

  return { success: true, alreadyCheckedIn: false }
}
