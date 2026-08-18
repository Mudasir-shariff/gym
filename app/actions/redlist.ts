"use server"

import { db } from "@/lib/db"
import { auth } from "@/auth"
import { computeAtRiskMembers } from "@/lib/redlist"
import { FollowUpOutcome } from "@prisma/client"
import { revalidatePath } from "next/cache"

export async function triggerRedlistScanAction() {
  const session = await auth()
  if (!session || (session.user.role !== "OWNER" && session.user.role !== "STAFF")) {
    throw new Error("Unauthorized")
  }

  const createdCount = await computeAtRiskMembers()
  revalidatePath("/redlist")
  return createdCount
}

export async function triggerRedlistScanFormAction() {
  await triggerRedlistScanAction()
}

export async function markFollowUpOutcomeAction(data: {
  caseId: string
  outcome: FollowUpOutcome
  channel: string
  notes?: string
  nextActionDate?: string // ISO date string
}) {
  const session = await auth()
  if (!session || (session.user.role !== "OWNER" && session.user.role !== "STAFF")) {
    throw new Error("Unauthorized")
  }

  const { caseId, outcome, channel, notes, nextActionDate } = data

  await db.$transaction(async (tx) => {
    // 1. Create FollowUp record
    await tx.followUp.create({
      data: {
        caseId,
        outcome,
        channel,
        notes: notes || null,
        staffActorId: session.user.id,
        nextActionDate: nextActionDate ? new Date(nextActionDate) : null
      }
    })

    // 2. Determine new status for NoShowCase
    let newStatus = "CONTACTED"
    if (outcome === "WILL_RETURN" || outcome === "INJURED" || outcome === "TRAVELLING" || outcome === "TIMING_ISSUE" || outcome === "UNHAPPY") {
      newStatus = nextActionDate ? "FOLLOW_UP_DUE" : "CONTACTED"
    } else if (outcome === "NO_RESPONSE") {
      newStatus = nextActionDate ? "FOLLOW_UP_DUE" : "OPEN" // Keep open if no response and no next action
    } else if (outcome === "CANCELLED") {
      newStatus = "CLOSED"
    }

    // 3. Update the NoShowCase
    await tx.noShowCase.update({
      where: { id: caseId },
      data: {
        status: newStatus as any, // type casting as prisma enums
        nextActionDate: nextActionDate ? new Date(nextActionDate) : null
      }
    })
  })

  revalidatePath("/redlist")
  return { success: true }
}
