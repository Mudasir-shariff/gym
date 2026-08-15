import { auth } from "@/auth"
import { db } from "@/lib/db"
import { redirect } from "next/navigation"
import { RenewClient } from "./renew-client"

export default async function RenewPage() {
  const session = await auth()
  if (!session?.user?.memberId) redirect("/login")

  const member = await db.member.findUnique({
    where: { id: session.user.memberId },
    include: {
      memberships: {
        where: { status: { in: ["ACTIVE", "FROZEN", "PENDING", "EXPIRED"] } },
        orderBy: { expiryDate: "desc" },
        take: 1
      }
    }
  })

  if (!member) redirect("/login")
  
  const membership = member.memberships[0]
  if (!membership) {
    return (
      <div className="p-8 text-center text-red-400">
        You don't have an active membership record to renew. Please visit the front desk.
      </div>
    )
  }

  // Check if there is already a PENDING_VERIFICATION payment for this member
  const pendingPayment = await db.payment.findFirst({
    where: { 
      memberId: member.id, 
      status: "PENDING_VERIFICATION" 
    }
  })

  const plans = await db.plan.findMany({
    where: { active: true },
    orderBy: { durationMonths: "asc" }
  })

  return (
    <div className="max-w-4xl mx-auto p-4 md:p-8">
      <h1 className="text-3xl font-bold font-heading text-[var(--accent-primary)] mb-8">Renew Membership</h1>
      
      <RenewClient 
        membershipId={membership.id}
        plans={plans}
        initialStep={pendingPayment ? "pending" : "select_plan"}
      />
    </div>
  )
}
