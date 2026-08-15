"use client"

import { useEffect, useState } from "react"

export function UpiQr({ vpa, amountPaise, note }: { vpa: string, amountPaise: number, note: string }) {
  const [qrUrl, setQrUrl] = useState<string>("")
  const [link, setLink] = useState<string>("")

  useEffect(() => {
    async function init() {
      // Import functions from the lib only when on client
      const { buildUpiLink, buildUpiQrBase64 } = await import("@/lib/upi")
      
      const upiLink = buildUpiLink({ vpa, payeeName: "Gym", amountPaise, note })
      setLink(upiLink)
      
      const qrBase64 = await buildUpiQrBase64(upiLink)
      setQrUrl(qrBase64)
    }
    init()
  }, [vpa, amountPaise, note])

  return (
    <div className="space-y-6 flex flex-col items-center">
      {link ? (
        <a 
          href={link} 
          className="w-full py-4 bg-green-600 hover:bg-green-500 text-white font-bold rounded-lg text-center transition-colors shadow-lg block"
        >
          Pay via UPI App (Phone)
        </a>
      ) : (
        <div className="w-full py-4 bg-gray-800 animate-pulse rounded-lg"></div>
      )}
      
      <div className="text-sm text-[var(--text-muted)] uppercase tracking-widest text-center">Or scan QR code</div>
      
      <div className="bg-white p-4 rounded-xl inline-block shadow-lg">
        {qrUrl ? (
          <img src={qrUrl} alt="UPI QR Code" className="w-48 h-48" />
        ) : (
          <div className="w-48 h-48 bg-gray-200 animate-pulse rounded-lg"></div>
        )}
      </div>
      
      <div className="text-center text-xs text-[var(--text-muted)] font-mono">
        VPA: {vpa}
      </div>
    </div>
  )
}
