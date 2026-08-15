"use client"

import { useState } from "react"
import { AddOn } from "@prisma/client"
import { createAddOnOrder } from "@/app/actions/addons"
import { submitUtrForPayment } from "@/app/actions/payments"
import { UpiQr } from "@/app/(member)/renew/upi-qr"
import Link from "next/link"

type Step = "confirm" | "pay" | "pending"

export function BuyClient({ addOn }: { addOn: AddOn }) {
  const [step, setStep] = useState<Step>("confirm")
  const [quantity, setQuantity] = useState(1)
  const [paymentInfo, setPaymentInfo] = useState<{ paymentId: string, amountPaise: number, ownerUpiId: string } | null>(null)
  
  const [utr, setUtr] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleConfirm = async () => {
    setIsSubmitting(true)
    try {
      const res = await createAddOnOrder(addOn.id, quantity)
      setPaymentInfo(res)
      setStep("pay")
    } catch (err: any) {
      console.error(err)
      alert(err.message || "Failed to create order")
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
        <Link href="/add-ons/my-orders" className="btn-secondary inline-block">
          View My Purchases
        </Link>
      </div>
    )
  }

  if (step === "pay" && paymentInfo) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="space-y-6">
          <div className="card-surface p-6 rounded-xl border border-white/5">
            <h2 className="text-xl font-bold mb-4">Payment Details</h2>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-[var(--text-muted)]">Add-on</span>
                <span className="font-bold">{addOn.title}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--text-muted)]">Quantity</span>
                <span className="font-bold">{quantity}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--text-muted)]">Total Amount</span>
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
              note={`Gym Addon - ${addOn.title}`}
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

  return (
    <div className="card-surface p-6 rounded-xl border border-white/5 max-w-md">
      <h3 className="text-2xl font-bold mb-2">{addOn.title}</h3>
      <p className="text-sm text-[var(--text-muted)] mb-6">{addOn.type}</p>
      
      <div className="space-y-6 mb-8">
        <div>
          <label className="block text-sm text-[var(--text-secondary)] mb-2">Quantity</label>
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setQuantity(q => Math.max(1, q - 1))}
              className="w-10 h-10 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center font-bold"
            >
              -
            </button>
            <span className="text-xl font-bold">{quantity}</span>
            <button 
              onClick={() => setQuantity(q => addOn.capacity ? Math.min(addOn.capacity, q + 1) : q + 1)}
              className="w-10 h-10 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center font-bold"
            >
              +
            </button>
          </div>
          {addOn.capacity !== null && (
            <p className="text-xs text-[var(--text-muted)] mt-2">Max available: {addOn.capacity}</p>
          )}
        </div>

        <div className="flex justify-between items-center py-4 border-t border-white/10">
          <span className="font-bold">Total Price</span>
          <span className="text-2xl font-black text-[var(--accent-primary)]">
            ₹{((addOn.pricePaise * quantity) / 100).toFixed(2)}
          </span>
        </div>
      </div>

      <button 
        onClick={handleConfirm}
        disabled={isSubmitting}
        className="w-full btn-primary py-4 font-bold disabled:opacity-50"
      >
        {isSubmitting ? "Processing..." : "Proceed to Payment"}
      </button>
    </div>
  )
}
