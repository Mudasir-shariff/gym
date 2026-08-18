import { auth } from "@/auth"
import { redirect } from "next/navigation"
import { processStaticQrScanAction } from "@/app/actions/static-attendance"
import Link from "next/link"

export default async function StaticScanPage() {
  const session = await auth()

  if (!session) {
    // Redirect to login with callback URL
    redirect("/login?callbackUrl=/scan")
  }

  if (session.user.role !== "MEMBER") {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-[var(--bg-base)]">
        <div className="text-center bg-black/40 p-8 rounded-3xl border border-red-500/20 w-full max-w-sm">
          <div className="w-20 h-20 bg-red-500/20 text-red-500 rounded-full flex items-center justify-center mx-auto mb-6 text-4xl">
            ✕
          </div>
          <h1 className="text-2xl font-bold mb-2">Access Denied</h1>
          <p className="text-[var(--text-muted)]">Only members can check in.</p>
          <Link href="/" className="mt-8 block text-[var(--accent-primary)] hover:underline">Return to Dashboard</Link>
        </div>
      </div>
    )
  }

  // Attempt to check in
  const result = await processStaticQrScanAction()

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-[var(--bg-base)]">
      <div className="text-center bg-black/40 p-8 rounded-3xl border border-white/10 w-full max-w-sm animate-in zoom-in duration-300">
        
        {result.success ? (
          <>
            <div className="w-24 h-24 bg-green-500/20 text-green-500 rounded-full flex items-center justify-center mx-auto mb-6 text-5xl shadow-[0_0_30px_rgba(34,197,94,0.3)]">
              ✓
            </div>
            <h1 className="text-3xl font-black mb-2 text-white">
              {result.alreadyCheckedIn ? "Already Checked In" : "Checked In!"}
            </h1>
            <p className="text-[var(--text-muted)] text-sm mb-8">
              {result.alreadyCheckedIn 
                ? "You have already scanned successfully." 
                : "Your attendance has been marked. Have a great workout!"}
            </p>
          </>
        ) : (
          <>
            <div className="w-24 h-24 bg-red-500/20 text-red-500 rounded-full flex items-center justify-center mx-auto mb-6 text-5xl shadow-[0_0_30px_rgba(239,68,68,0.3)]">
              ✕
            </div>
            <h1 className="text-2xl font-black mb-2 text-white">Check-in Failed</h1>
            <p className="text-red-400 text-sm mb-8">
              {result.reason === "NO_ACTIVE_MEMBERSHIP" && "You do not have an active membership."}
              {result.reason === "MEMBERSHIP_FROZEN" && "Your membership is currently frozen."}
              {result.reason === "MEMBERSHIP_EXPIRED" && "Your membership has expired."}
              {(!["NO_ACTIVE_MEMBERSHIP", "MEMBERSHIP_FROZEN", "MEMBERSHIP_EXPIRED"].includes(result.reason as string)) && (result.reason || "Unknown error")}
            </p>
          </>
        )}

        <Link 
          href="/" 
          className="block w-full py-4 rounded-xl bg-white text-black font-bold tracking-wide hover:scale-[1.02] transition-all"
        >
          Go to Dashboard
        </Link>
      </div>
    </div>
  )
}
