import { db } from "./db"
import { auth } from "@/auth"

interface AuditLogOptions {
  action: string
  recordType: string
  recordId: string
  beforeData?: any
  afterData?: any
}

/**
 * Creates an immutable audit log entry.
 * Automatically resolves the actor from the current session if available.
 */
export async function createAuditLog(options: AuditLogOptions) {
  let actor = "system"
  
  try {
    const session = await auth()
    if (session?.user?.id) {
      actor = session.user.id
    }
  } catch (e) {
    // If auth() fails (e.g., called from a webhook where there is no session), default to "system" or "webhook"
    actor = "webhook/system"
  }

  await db.auditLog.create({
    data: {
      actor,
      action: options.action,
      recordType: options.recordType,
      recordId: options.recordId,
      beforeData: options.beforeData ? JSON.parse(JSON.stringify(options.beforeData)) : null,
      afterData: options.afterData ? JSON.parse(JSON.stringify(options.afterData)) : null,
    },
  })
}
