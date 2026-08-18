"use client"

import { useState, useEffect } from "react"
import QRCode from "react-qr-code"

export function QrDisplay() {
  const [qrUrl, setQrUrl] = useState<string>("")

  useEffect(() => {
    // Generate the static scan URL based on the current domain
    setQrUrl(`${window.location.origin}/scan`)
  }, [])

  const handlePrint = () => {
    window.print()
  }

  if (!qrUrl) return null // Hide until mounted

  return (
    <div className="flex flex-col items-center justify-center gap-8 min-h-[70vh]">
      {/* Hide this print button when actually printing */}
      <style dangerouslySetInnerHTML={{__html: `
        @media print {
          .no-print { display: none !important; }
          body { background: white !important; color: black !important; }
          .card-surface { background: white !important; box-shadow: none !important; border: 2px solid black !important; }
        }
      `}} />

      <div className="card-surface p-12 rounded-3xl shadow-2xl relative bg-white flex flex-col items-center">
        
        <h1 className="text-4xl font-black mb-2 text-black text-center tracking-tighter">
          GYM CHECK-IN
        </h1>
        <p className="text-gray-500 mb-8 font-medium">Scan to mark your attendance</p>

        <div className="bg-white p-4 rounded-xl relative border-4 border-black">
          <QRCode 
            value={qrUrl} 
            size={360}
            level="H" 
          />
        </div>
        
        <p className="mt-8 text-black font-mono text-sm tracking-widest text-center">
          Login with Google
        </p>

        {/* Decorative corner accents (Black for print) */}
        <div className="absolute top-0 left-0 w-12 h-12 border-t-8 border-l-8 border-black rounded-tl-3xl -translate-x-3 -translate-y-3"></div>
        <div className="absolute top-0 right-0 w-12 h-12 border-t-8 border-r-8 border-black rounded-tr-3xl translate-x-3 -translate-y-3"></div>
        <div className="absolute bottom-0 left-0 w-12 h-12 border-b-8 border-l-8 border-black rounded-bl-3xl -translate-x-3 translate-y-3"></div>
        <div className="absolute bottom-0 right-0 w-12 h-12 border-b-8 border-r-8 border-black rounded-br-3xl translate-x-3 translate-y-3"></div>
      </div>

      <button 
        onClick={handlePrint}
        className="no-print mt-4 px-8 py-4 bg-white text-black font-bold rounded-xl shadow-lg hover:scale-105 transition-all flex items-center gap-2"
      >
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
        </svg>
        Print QR Code
      </button>
    </div>
  )
}
