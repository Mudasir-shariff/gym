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
    <div className="w-full max-w-md p-8 md:p-10 rounded-[2rem] card-surface shadow-2xl relative overflow-hidden animate-in fade-in zoom-in-95 duration-500">
      {/* Decorative gradient blob */}
      <div className="absolute -top-24 -right-24 w-64 h-64 bg-[var(--accent-primary)] rounded-full blur-[100px] opacity-20 pointer-events-none" />
      
      <div className="text-center mb-10 relative z-10">
        <h1 className="text-3xl font-black mb-3 tracking-tight text-transparent bg-clip-text bg-gradient-to-br from-white to-white/70">Welcome Back</h1>
        <p className="text-[var(--text-muted)] text-sm">
          {step === "PHONE" ? "Enter your phone number to access the command center" : `We sent a secure code to ${phone}`}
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
              className="w-full px-5 py-4 rounded-xl bg-black/40 border border-white/10 text-[var(--text-primary)] placeholder-white/20 focus:outline-none focus:border-[var(--accent-primary)] focus:ring-1 focus:ring-[var(--accent-primary)] transition-all"
              required
            />
          </div>
          <button
            type="submit"
            disabled={isLoading || !phone}
            className="group relative w-full py-4 rounded-xl bg-white text-black font-bold tracking-wide hover:scale-[1.02] transition-all disabled:opacity-50 overflow-hidden"
          >
            <span className="relative z-10">{isLoading ? "Sending..." : "Continue with Phone"}</span>
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-black/10 to-transparent -translate-x-[200%] group-hover:translate-x-[200%] transition-transform duration-700" />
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
              className="w-full px-5 py-4 rounded-xl bg-black/40 border border-white/10 text-[var(--text-primary)] text-center tracking-[1em] text-2xl font-mono focus:outline-none focus:border-[var(--accent-primary)] focus:ring-1 focus:ring-[var(--accent-primary)] transition-all"
              required
            />
          </div>
          <button
            type="submit"
            disabled={isLoading || code.length !== 6}
            className="group relative w-full py-4 rounded-xl bg-white text-black font-bold tracking-wide hover:scale-[1.02] transition-all disabled:opacity-50 overflow-hidden"
          >
            <span className="relative z-10">{isLoading ? "Verifying..." : "Verify & Access"}</span>
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-black/10 to-transparent -translate-x-[200%] group-hover:translate-x-[200%] transition-transform duration-700" />
          </button>
          <button
            type="button"
            onClick={() => {
              setStep("PHONE")
              setCode("")
              setError(null)
            }}
            disabled={isLoading}
            className="w-full py-2 text-sm text-[var(--text-muted)] hover:text-white transition-colors"
          >
            Use a different phone number
          </button>
        </form>
      )}
    </div>
  )
}
