"use server"

import { auth } from "@/auth"

/**
 * Example Server Action demonstrating server-side role and session checking.
 * Every action in the app MUST do this before performing operations.
 */
export async function whoAmI() {
  const session = await auth()

  if (!session?.user) {
    return { ok: false, error: "Unauthorized" }
  }

  // Returning user info safely (never return password hashes or raw db objects directly)
  return {
    ok: true,
    data: {
      userId: session.user.id,
      role: session.user.role,
      memberId: session.user.memberId,
    }
  }
}
