"use client"

import { useState } from "react"
import { signIn } from "next-auth/react"
import { requestOtp } from "@/app/actions/auth"

export function LoginForm() {
  const [step, setStep] = useState<"PHONE" | "OTP">("PHONE")
  const [phone, setPhone] = useState("")
  const [code, setCode] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError(null)

    const formData = new FormData()
    formData.append("phone", phone)

    const result = await requestOtp(formData)

    if (!result.ok) {
      setError(result.error!)
      setIsLoading(false)
      return
    }

    setStep("OTP")
    setIsLoading(false)
  }

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError(null)

    const result = await signIn("credentials", {
      phone,
      code,
      redirect: false,
    })

    if (result?.error) {
      setError("Invalid or expired OTP. Please try again.")
      setIsLoading(false)
      return
    }

    // Success! Redirects are handled by middleware or NextAuth, but we can force a reload
    window.location.href = "/"
  }

  return (
    <div className="w-full max-w-md p-8 rounded-2xl card-surface shadow-2xl border border-white/5 relative overflow-hidden">
      {/* Decorative gradient blob */}
      <div className="absolute -top-24 -right-24 w-48 h-48 bg-[var(--accent-primary)] rounded-full blur-[80px] opacity-20 pointer-events-none" />
      
      <div className="text-center mb-8 relative z-10">
        <h1 className="text-3xl font-bold mb-2">Welcome Back</h1>
        <p className="text-[var(--text-muted)]">
          {step === "PHONE" ? "Enter your phone number to sign in" : `We sent an OTP to ${phone}`}
        </p>
      </div>

      {error && (
        <div className="mb-6 p-4 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
          {error}
        </div>
      )}

      {step === "PHONE" ? (
        <form onSubmit={handleSendOtp} className="space-y-6 relative z-10">
          <div>
            <label htmlFor="phone" className="block text-sm font-medium text-[var(--text-secondary)] mb-2">
              Phone Number
            </label>
            <input
              id="phone"
              type="tel"
              placeholder="+91 98765 43210"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              disabled={isLoading}
              className="w-full px-4 py-3 rounded-lg bg-[var(--bg-base)] border border-white/10 text-[var(--text-primary)] placeholder-white/30 focus:outline-none focus:border-[var(--accent-primary)] focus:ring-1 focus:ring-[var(--accent-primary)] transition-colors"
              required
            />
          </div>
          <button
            type="submit"
            disabled={isLoading || !phone}
            className="w-full py-3 rounded-lg bg-[var(--accent-primary)] hover:opacity-90 text-white font-semibold transition-opacity disabled:opacity-50"
          >
            {isLoading ? "Sending..." : "Send OTP"}
          </button>
        </form>
      ) : (
        <form onSubmit={handleVerifyOtp} className="space-y-6 relative z-10">
          <div>
            <label htmlFor="code" className="block text-sm font-medium text-[var(--text-secondary)] mb-2">
              6-Digit OTP
            </label>
            <input
              id="code"
              type="text"
              placeholder="123456"
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
              disabled={isLoading}
              className="w-full px-4 py-3 rounded-lg bg-[var(--bg-base)] border border-white/10 text-[var(--text-primary)] text-center tracking-[0.5em] text-xl focus:outline-none focus:border-[var(--accent-primary)] focus:ring-1 focus:ring-[var(--accent-primary)] transition-colors"
              required
            />
          </div>
          <button
            type="submit"
            disabled={isLoading || code.length !== 6}
            className="w-full py-3 rounded-lg bg-[var(--accent-primary)] hover:opacity-90 text-white font-semibold transition-opacity disabled:opacity-50"
          >
            {isLoading ? "Verifying..." : "Verify & Sign In"}
          </button>
          <button
            type="button"
            onClick={() => {
              setStep("PHONE")
              setCode("")
              setError(null)
            }}
            disabled={isLoading}
            className="w-full py-2 text-sm text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
          >
            Use a different phone number
          </button>
        </form>
      )}
    </div>
  )
}
