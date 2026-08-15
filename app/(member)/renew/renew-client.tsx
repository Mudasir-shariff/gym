"use client"

import { useState } from "react"
import { Plan } from "@prisma/client"
import { createRenewalOrder, submitUtrForPayment } from "@/app/actions/payments"
import { UpiQr } from "./upi-qr"
import Link from "next/link"

type Step = "select_plan" | "pay" | "pending"

export function RenewClient({ 
  membershipId, 
  plans, 
  initialStep 
}: { 
  membershipId: string, 
  plans: Plan[],
  initialStep: Step 
}) {
  const [step, setStep] = useState<Step>(initialStep)
  const [selectedPlan, setSelectedPlan] = useState<Plan | null>(null)
  const [paymentInfo, setPaymentInfo] = useState<{ paymentId: string, amountPaise: number, ownerUpiId: string } | null>(null)
  
  const [utr, setUtr] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleSelectPlan = async (plan: Plan) => {
    setSelectedPlan(plan)
    setIsSubmitting(true)
    try {
      const res = await createRenewalOrder(membershipId, plan.id)
      setPaymentInfo(res)
      setStep("pay")
    } catch (err) {
      console.error(err)
      alert("Failed to create order")
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleSubmitUtr = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!utr || !paymentInfo) return

    setIsSubmitting(true)
    try {
      await submitUtrForPayment(paymentInfo.paymentId, utr)
      setStep("pending")
    } catch (err) {
      console.error(err)
      alert("Failed to submit UTR")
    } finally {
      setIsSubmitting(false)
    }
  }

  if (step === "pending") {
    return (
      <div className="card-surface p-8 text-center space-y-6 rounded-xl border border-white/5">
        <div className="w-20 h-20 mx-auto bg-orange-500/10 text-orange-500 flex items-center justify-center rounded-full text-4xl">
          ⏳
        </div>
        <div>
          <h2 className="text-2xl font-bold mb-2">Submitted for Verification</h2>
          <p className="text-[var(--text-muted)] max-w-md mx-auto">
            Your payment reference has been received. Our staff will manually verify the payment in their UPI app, usually within a few hours.
          </p>
        </div>
        <Link href="/profile" className="btn-secondary inline-block">
          Return to Profile
        </Link>
      </div>
    )
  }

  if (step === "pay" && paymentInfo && selectedPlan) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="space-y-6">
          <div className="card-surface p-6 rounded-xl border border-white/5">
            <h2 className="text-xl font-bold mb-4">Payment Details</h2>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-[var(--text-muted)]">Plan</span>
                <span className="font-bold">{selectedPlan.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--text-muted)]">Amount</span>
                <span className="font-bold text-[var(--accent-primary)]">
                  ₹{(paymentInfo.amountPaise / 100).toFixed(2)}
                </span>
              </div>
            </div>
          </div>

          <div className="card-surface p-6 rounded-xl border border-white/5">
            <h3 className="font-bold mb-4">Step 1: Pay via UPI App</h3>
            <UpiQr 
              vpa={paymentInfo.ownerUpiId}
              amountPaise={paymentInfo.amountPaise}
              note={`Gym Renewal - ${selectedPlan.name}`}
            />
          </div>
        </div>

        <div className="card-surface p-6 rounded-xl border border-[var(--accent-primary)]/50 shadow-[0_0_15px_rgba(228,20,122,0.1)]">
          <h3 className="font-bold text-xl mb-4 text-[var(--accent-primary)]">Step 2: Confirm Payment</h3>
          <p className="text-sm text-[var(--text-muted)] mb-6">
            After paying in your UPI app, please enter the 12-digit UTR (Transaction Reference) below to notify our staff.
          </p>
          
          <form onSubmit={handleSubmitUtr} className="space-y-4">
            <div>
              <label className="block text-sm text-[var(--text-secondary)] mb-1">UTR / Transaction Reference *</label>
              <input 
                type="text" 
                required
                value={utr}
                onChange={e => setUtr(e.target.value)}
                className="w-full bg-black/50 border border-white/10 rounded-lg p-3 text-white focus:border-[var(--accent-primary)] outline-none"
                placeholder="e.g. 312345678901"
              />
            </div>
            
            <button 
              type="submit" 
              disabled={isSubmitting || !utr}
              className="w-full btn-primary py-4 font-bold disabled:opacity-50"
            >
              {isSubmitting ? "Submitting..." : "I have paid"}
            </button>
          </form>
        </div>
      </div>
    )
  }

  // step === "select_plan"
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      {plans.map(plan => {
        const amount = (plan.basePricePaise - plan.discountPaise) / 100
        return (
          <div key={plan.id} className="card-surface p-6 rounded-xl border border-white/5 hover:border-[var(--accent-primary)] transition-colors flex flex-col">
            <h3 className="text-xl font-bold mb-2">{plan.name}</h3>
            <div className="text-3xl font-black text-[var(--accent-primary)] mb-6">
              ₹{amount}
            </div>
            <ul className="space-y-3 mb-8 flex-1 text-sm text-[var(--text-muted)]">
              <li>✔️ {plan.durationMonths} Months Access</li>
              {plan.discountPaise > 0 && (
                <li className="text-green-400">✔️ Saves ₹{plan.discountPaise / 100}</li>
              )}
            </ul>
            <button 
              onClick={() => handleSelectPlan(plan)}
              disabled={isSubmitting}
              className="w-full btn-secondary disabled:opacity-50"
            >
              Select Plan
            </button>
          </div>
        )
      })}
    </div>
  )
}
