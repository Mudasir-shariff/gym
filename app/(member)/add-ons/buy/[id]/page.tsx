import { auth } from "@/auth"
import { db } from "@/lib/db"
import { notFound, redirect } from "next/navigation"
import { BuyClient } from "./buy-client"

export default async function BuyAddOnPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session?.user?.memberId) redirect("/login")

  const { id } = await params
  
  const addOn = await db.addOn.findUnique({
    where: { id }
  })

  if (!addOn || !addOn.active) return notFound()

  return (
    <div className="max-w-4xl mx-auto space-y-8 p-4">
      <div>
        <h1 className="text-3xl font-bold font-heading text-[var(--accent-primary)]">Purchase Add-on</h1>
        <p className="text-[var(--text-muted)]">Complete your purchase for {addOn.title}.</p>
      </div>

      <BuyClient addOn={addOn} />
    </div>
  )
}
