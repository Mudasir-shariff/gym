"use server"

import { db } from "@/lib/db"
import { auth } from "@/auth"
import { signQrToken, verifyQrToken, QrPayload } from "@/lib/qr-tokens"
import { onValidCheckIn } from "@/lib/hooks"
import { createId } from "@paralleldrive/cuid2"
import { redirect } from "next/navigation"

/**
 * Generates a new signed QR token, valid for 25 seconds.
 * Called by the Owner/Staff gate display screen.
 */
export async function generateQrTokenAction() {
  const session = await auth()
  if (!session || (session.user.role !== "OWNER" && session.user.role !== "STAFF")) {
    throw new Error("Unauthorized")
  }

  const payload: QrPayload = {
    i: createId(), // unique session ID
    e: Date.now() + 25000 // expires in 25 seconds
  }

  return signQrToken(payload)
}

/**
 * Processes a scanned QR token from the member app.
 */
export async function processQrScanAction(token: string) {
  const session = await auth()
  if (!session || session.user.role !== "MEMBER" || !session.user.memberId) {
    return { success: false, reason: "UNAUTHORIZED" }
  }

  const memberId = session.user.memberId

  // 1. Verify Token
  let payload: QrPayload
  try {
    payload = verifyQrToken(token)
  } catch (error: any) {
    if (error.message === "Token expired") {
      return { success: false, reason: "EXPIRED_QR" }
    }
    return { success: false, reason: "INVALID_QR" }
  }

  // 2. Fetch Member & Settings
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

  // 3. Duplicate scan check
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
      success: false, 
      reason: "ALREADY_CHECKED_IN", 
      time: recentAttendance.checkInAt 
    }
  }

  // 4. Validate Membership Status
  const activeMembership = member.memberships[0]
  if (!activeMembership) {
    return { success: false, reason: "NO_ACTIVE_MEMBERSHIP" }
  }

  if (activeMembership.status === "FROZEN") {
    return { success: false, reason: "MEMBERSHIP_FROZEN", date: activeMembership.freezeStart }
  }

  // If expired by date (but status hasn't been updated yet by cron)
  const endOfExpiryDay = new Date(activeMembership.expiryDate);
  endOfExpiryDay.setHours(23, 59, 59, 999);
  if (endOfExpiryDay < new Date()) {
    return { success: false, reason: "MEMBERSHIP_EXPIRED", date: activeMembership.expiryDate }
  }

  // 5. Create Attendance Record
  await db.attendance.create({
    data: {
      memberId,
      source: "QR",
      qrSessionId: payload.i,
      checkInAt: new Date(),
    }
  })

  // 6. Fire async hooks (don't await if they are heavy, but here we do)
  await onValidCheckIn(memberId)

  return { success: true }
}

/**
 * Processes an assisted check-in by Staff/Owner.
 */
export async function assistedCheckInAction(memberId: string, reason: string) {
  const session = await auth()
  if (!session || (session.user.role !== "STAFF" && session.user.role !== "OWNER")) {
    throw new Error("Unauthorized")
  }

  if (!reason || reason.trim() === "") {
    throw new Error("A reason must be provided for assisted check-in.")
  }

  const staffActorId = session.user.id

  // Create attendance
  const attendance = await db.attendance.create({
    data: {
      memberId,
      source: "ASSISTED",
      correctionReason: reason,
      staffActorId,
      checkInAt: new Date()
    }
  })

  // Log in AuditLog
  await db.auditLog.create({
    data: {
      actor: staffActorId,
      action: "ASSISTED_CHECKIN",
      recordType: "Attendance",
      recordId: attendance.id,
      afterData: JSON.stringify({ reason }),
    }
  })

  await onValidCheckIn(memberId)

  return { success: true }
}

export async function assistedCheckInFormAction(memberId: string, formData: FormData) {
  const reason = formData.get("reason") as string
  await assistedCheckInAction(memberId, reason)
  redirect("/members/" + memberId)
}
