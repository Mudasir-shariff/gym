"use client"

import { useState, useEffect } from "react"
import QRCode from "react-qr-code"
import { generateQrTokenAction } from "@/app/actions/attendance"

export function QrDisplay() {
  const [token, setToken] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [timeLeft, setTimeLeft] = useState<number>(25)

  useEffect(() => {
    let isMounted = true

    const fetchToken = async () => {
      try {
        const newToken = await generateQrTokenAction()
        if (isMounted) {
          setToken(newToken)
          setTimeLeft(25)
          setError(null)
        }
      } catch (err: unknown) {
        if (isMounted) {
          console.error(err)
          const errorMessage = err instanceof Error ? err.message : "Failed to generate QR"
          setError(errorMessage)
        }
      }
    }

    // Initial fetch
    fetchToken()

    // Setup interval for token refresh every 25 seconds
    const interval = setInterval(fetchToken, 25000)

    // Setup timer for visual countdown
    const timer = setInterval(() => {
      setTimeLeft(prev => Math.max(0, prev - 1))
    }, 1000)

    return () => {
      isMounted = false
      clearInterval(interval)
      clearInterval(timer)
    }
  }, [])

  if (error) {
    return <div className="text-red-400 p-4 border border-red-500/20 rounded-xl bg-red-500/10">Error: {error}</div>
  }

  if (!token) {
    return <div className="animate-pulse w-64 h-64 bg-white/5 rounded-xl flex items-center justify-center">Loading...</div>
  }

  return (
    <div className="flex flex-col items-center gap-8">
      <div className="bg-white p-6 rounded-3xl shadow-2xl shadow-[var(--accent-primary)]/20 relative">
        <QRCode 
          value={token} 
          size={320}
          level="H" // High error correction
        />
        
        {/* Decorative corner accents */}
        <div className="absolute top-0 left-0 w-8 h-8 border-t-4 border-l-4 border-[var(--accent-primary)] rounded-tl-3xl -translate-x-2 -translate-y-2"></div>
        <div className="absolute top-0 right-0 w-8 h-8 border-t-4 border-r-4 border-[var(--accent-primary)] rounded-tr-3xl translate-x-2 -translate-y-2"></div>
        <div className="absolute bottom-0 left-0 w-8 h-8 border-b-4 border-l-4 border-[var(--accent-primary)] rounded-bl-3xl -translate-x-2 translate-y-2"></div>
        <div className="absolute bottom-0 right-0 w-8 h-8 border-b-4 border-r-4 border-[var(--accent-primary)] rounded-br-3xl translate-x-2 translate-y-2"></div>
      </div>

      <div className="flex flex-col items-center gap-2">
        <p className="text-[var(--text-muted)] text-lg">Scan this code using your Member App to check in.</p>
        <div className="flex items-center gap-3">
          <div className="w-48 h-2 bg-white/10 rounded-full overflow-hidden">
            <div 
              className="h-full bg-[var(--accent-primary)] transition-all duration-1000 ease-linear"
              style={{ width: `${(timeLeft / 25) * 100}%` }}
            />
          </div>
          <span className="font-mono text-[var(--accent-primary)] w-8">{timeLeft}s</span>
        </div>
      </div>
    </div>
  )
}
