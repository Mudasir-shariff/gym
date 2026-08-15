"use client"

import { useState } from "react"
import { 
  removeMemberAction, 
  restoreMemberAction, 
  changePlanAction, 
  grantAddOnAction, 
  recordOfflinePaymentAction 
} from "@/app/actions/members"
import { useRouter } from "next/navigation"

export function OwnerControls({ 
  member, 
  plans, 
  addOns, 
  role 
}: { 
  member: any, 
  plans: any[], 
  addOns: any[], 
  role: string 
}) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  
  // States for forms
  const [offlinePaymentVisible, setOfflinePaymentVisible] = useState(false)
  const [changePlanVisible, setChangePlanVisible] = useState(false)
  const [grantAddOnVisible, setGrantAddOnVisible] = useState(false)

  const handleRemove = async () => {
    if (!confirm("Are you sure you want to remove this member? This will set their status to CANCELLED.")) return
    const reason = prompt("Reason for removal:")
    if (!reason) return

    setLoading(true)
    const res = await removeMemberAction(member.id, reason)
    setLoading(false)
    if (!res.ok) alert(res.error)
  }

  const handleRestore = async () => {
    const reason = prompt("Reason for restoring:")
    if (!reason) return

    setLoading(true)
    const res = await restoreMemberAction(member.id, reason)
    setLoading(false)
    if (!res.ok) alert(res.error)
  }

  return (
    <div className="space-y-4">
      {error && <div className="p-3 bg-red-100 text-red-700 rounded-lg">{error}</div>}

      <div className="flex gap-2 flex-wrap">
        <button 
          onClick={() => setOfflinePaymentVisible(!offlinePaymentVisible)}
          className="px-4 py-2 bg-emerald-600 text-white rounded-lg font-medium"
        >
          Record Offline Payment
        </button>

        {role === "OWNER" && (
          <>
            <button 
              onClick={() => setChangePlanVisible(!changePlanVisible)}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg font-medium"
            >
              Change Plan
            </button>
            <button 
              onClick={() => setGrantAddOnVisible(!grantAddOnVisible)}
              className="px-4 py-2 bg-purple-600 text-white rounded-lg font-medium"
            >
              Grant Add-on
            </button>
            {member.status === "CANCELLED" ? (
              <button onClick={handleRestore} disabled={loading} className="px-4 py-2 bg-gray-600 text-white rounded-lg font-medium">Restore Member</button>
            ) : (
              <button onClick={handleRemove} disabled={loading} className="px-4 py-2 bg-red-600 text-white rounded-lg font-medium">Remove Member</button>
            )}
          </>
        )}
      </div>

      {offlinePaymentVisible && (
        <div className="p-4 border rounded-lg bg-gray-50">
          <h3 className="font-bold mb-2">Record Offline Payment</h3>
          <form action={async (formData) => {
            setLoading(true)
            const amount = Number(formData.get("amount")) * 100
            const method = formData.get("method") as string
            const ref = formData.get("reference") as string
            const notes = formData.get("notes") as string
            
            const res = await recordOfflinePaymentAction(member.id, amount, method, ref, notes)
            setLoading(false)
            if (res.ok) {
              setOfflinePaymentVisible(false)
              router.refresh()
            } else {
              setError(res.error || "Failed")
            }
          }} className="space-y-3">
            <div>
              <label className="block text-sm font-medium">Amount (₹)</label>
              <input type="number" name="amount" required min="0" className="w-full p-2 border rounded" />
            </div>
            <div>
              <label className="block text-sm font-medium">Method</label>
              <select name="method" className="w-full p-2 border rounded">
                <option value="CASH">Cash</option>
                <option value="BANK_TRANSFER">Bank Transfer</option>
                <option value="UPI_MANUAL">UPI (Direct)</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium">Reference / Receipt Number</label>
              <input type="text" name="reference" className="w-full p-2 border rounded" />
            </div>
            <div>
              <label className="block text-sm font-medium">Notes</label>
              <input type="text" name="notes" className="w-full p-2 border rounded" />
            </div>
            <button disabled={loading} className="w-full py-2 bg-emerald-600 text-white rounded font-medium">Save Payment</button>
          </form>
        </div>
      )}

      {changePlanVisible && role === "OWNER" && (
        <div className="p-4 border rounded-lg bg-gray-50">
          <h3 className="font-bold mb-2">Change Membership Plan</h3>
          <p className="text-sm text-gray-600 mb-4">Note: This will change the plan mid-cycle. You can record a payment for the difference if needed.</p>
          <form action={async (formData) => {
            setLoading(true)
            const membershipId = member.memberships?.[0]?.id // Using the first membership for MVP
            if (!membershipId) {
              setError("No active membership found to change.")
              setLoading(false)
              return
            }
            const planId = formData.get("planId") as string
            const amount = Number(formData.get("amount")) * 100
            
            const res = await changePlanAction(membershipId, planId, amount)
            setLoading(false)
            if (res.ok) {
              setChangePlanVisible(false)
              router.refresh()
            } else {
              setError(res.error || "Failed")
            }
          }} className="space-y-3">
            <div>
              <label className="block text-sm font-medium">New Plan</label>
              <select name="planId" required className="w-full p-2 border rounded">
                <option value="">Select Plan</option>
                {plans.map(p => (
                  <option key={p.id} value={p.id}>{p.name} (₹{p.basePricePaise / 100})</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium">Amount to Charge/Override (₹)</label>
              <input type="number" name="amount" required defaultValue="0" min="0" className="w-full p-2 border rounded" />
            </div>
            <button disabled={loading} className="w-full py-2 bg-blue-600 text-white rounded font-medium">Change Plan</button>
          </form>
        </div>
      )}

      {grantAddOnVisible && role === "OWNER" && (
        <div className="p-4 border rounded-lg bg-gray-50">
          <h3 className="font-bold mb-2">Grant Complimentary Add-On</h3>
          <form action={async (formData) => {
            setLoading(true)
            const addOnId = formData.get("addOnId") as string
            const reason = formData.get("reason") as string
            
            const res = await grantAddOnAction(member.id, addOnId, reason)
            setLoading(false)
            if (res.ok) {
              setGrantAddOnVisible(false)
              router.refresh()
            } else {
              setError(res.error || "Failed")
            }
          }} className="space-y-3">
            <div>
              <label className="block text-sm font-medium">Add-On</label>
              <select name="addOnId" required className="w-full p-2 border rounded">
                <option value="">Select Add-On</option>
                {addOns.map(a => (
                  <option key={a.id} value={a.id}>{a.title}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium">Reason (Required)</label>
              <input type="text" name="reason" required placeholder="e.g. Compensation for downtime" className="w-full p-2 border rounded" />
            </div>
            <button disabled={loading} className="w-full py-2 bg-purple-600 text-white rounded font-medium">Grant Add-On</button>
          </form>
        </div>
      )}
    </div>
  )
}
