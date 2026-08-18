"use client"

import { useState } from "react"
import { Scanner } from "@yudiel/react-qr-scanner"
import { processQrScanAction } from "@/app/actions/attendance"
import Link from "next/link"

type ScanState = "IDLE" | "SCANNING" | "SUCCESS" | "ALREADY_CHECKED_IN" | "MEMBERSHIP_FROZEN" | "MEMBERSHIP_EXPIRED" | "NO_ACTIVE_MEMBERSHIP" | "INVALID_QR" | "EXPIRED_QR" | "UNAUTHORIZED" | "MEMBER_NOT_FOUND"

export default function MemberCheckInPage() {
  const [scanState, setScanState] = useState<ScanState>("SCANNING")
  const [extraData, setExtraData] = useState<any>(null)

  const handleScan = async (result: any) => {
    if (scanState !== "SCANNING") return
    if (!result || result.length === 0) return

    setScanState("IDLE") // pause scanning
    
    const token = result[0].rawValue
    try {
      let res;
      if (token.endsWith('/scan')) {
        const { processStaticQrScanAction } = await import('@/app/actions/static-attendance');
        res = await processStaticQrScanAction();
      } else {
        res = await processQrScanAction(token)
      }

      if (res.success) {
        if (res.alreadyCheckedIn) {
          setScanState("ALREADY_CHECKED_IN")
          setExtraData(res)
        } else {
          setScanState("SUCCESS")
        }
      } else {
        setScanState(res.reason as ScanState)
        setExtraData(res)
      }
    } catch (err) {
      setScanState("INVALID_QR")
    }
  }

  const reset = () => {
    setScanState("SCANNING")
    setExtraData(null)
  }

  return (
    <div className="max-w-md mx-auto min-h-[70vh] flex flex-col justify-center space-y-6">
      <div className="text-center space-y-2 mb-4">
        <h2 className="text-3xl font-bold font-heading text-[var(--accent-primary)]">Check-in</h2>
        <p className="text-[var(--text-muted)]">Scan the QR code at the front desk</p>
      </div>

      <div className="card-surface rounded-2xl overflow-hidden border border-white/10 relative shadow-2xl aspect-[4/5] flex items-center justify-center">
        
        {scanState === "SCANNING" && (
          <div className="w-full h-full relative">
            <Scanner 
              onScan={handleScan}
              formats={["qr_code"]}
              styles={{ container: { width: "100%", height: "100%" } }}
            />
            <div className="absolute inset-0 pointer-events-none border-[12px] border-black/30 mix-blend-overlay"></div>
          </div>
        )}

        {scanState === "SUCCESS" && (
          <div className="p-8 text-center space-y-4 animate-in zoom-in duration-300">
            <div className="w-24 h-24 bg-green-500 rounded-full flex items-center justify-center mx-auto mb-6 shadow-[0_0_40px_rgba(34,197,94,0.4)]">
              <svg className="w-12 h-12 text-black" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <h3 className="text-3xl font-bold text-green-400">Checked In!</h3>
            <p className="text-green-200/80">Have a great workout.</p>
          </div>
        )}

        {scanState === "ALREADY_CHECKED_IN" && (
          <div className="p-8 text-center space-y-4 animate-in zoom-in duration-300">
             <div className="w-24 h-24 bg-yellow-500 rounded-full flex items-center justify-center mx-auto mb-6">
              <svg className="w-12 h-12 text-black" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <h3 className="text-2xl font-bold text-yellow-400">Already Checked In</h3>
            <p className="text-yellow-200/80">
              You checked in at {extraData?.time ? new Date(extraData.time).toLocaleTimeString() : 'recently'}.
            </p>
          </div>
        )}

        {scanState === "MEMBERSHIP_FROZEN" && (
          <div className="p-8 text-center space-y-4 animate-in zoom-in duration-300">
            <div className="w-24 h-24 bg-orange-500 rounded-full flex items-center justify-center mx-auto mb-6">
              <svg className="w-12 h-12 text-black" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M10 9v6m4-6v6m7-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <h3 className="text-2xl font-bold text-orange-400">Membership Frozen</h3>
            <p className="text-orange-200/80">Your membership is currently paused. Please see the front desk.</p>
          </div>
        )}

        {(scanState === "EXPIRED_QR" || scanState === "INVALID_QR") && (
          <div className="p-8 text-center space-y-4 animate-in zoom-in duration-300">
             <div className="w-24 h-24 bg-red-500 rounded-full flex items-center justify-center mx-auto mb-6">
              <svg className="w-12 h-12 text-black" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </div>
            <h3 className="text-2xl font-bold text-red-400">Invalid QR Code</h3>
            <p className="text-red-200/80">This QR code has expired or is invalid. Please scan the current code on the screen.</p>
          </div>
        )}

        {(scanState === "MEMBERSHIP_EXPIRED" || scanState === "NO_ACTIVE_MEMBERSHIP") && (
          <div className="p-8 text-center space-y-4 animate-in zoom-in duration-300">
            <div className="w-24 h-24 bg-red-500 rounded-full flex items-center justify-center mx-auto mb-6">
              <svg className="w-12 h-12 text-black" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>
            <h3 className="text-2xl font-bold text-red-400">No Active Membership</h3>
            <p className="text-red-200/80">Your membership is expired or not active. Please renew at the front desk.</p>
          </div>
        )}

      </div>

      {scanState !== "SCANNING" && scanState !== "IDLE" && (
        <div className="flex justify-center gap-4 mt-6">
          <button onClick={reset} className="btn-primary">
            Scan Again
          </button>
          <Link href="/profile" className="btn-secondary">
            View Profile
          </Link>
        </div>
      )}

    </div>
  )
}
