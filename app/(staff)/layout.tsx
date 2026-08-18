import { auth } from "@/auth"
import Link from "next/link"
import { redirect } from "next/navigation"
import { Users, UserCheck, Monitor, ShieldAlert, LogOut } from "lucide-react"
import { signOutAction } from "@/app/actions/auth-actions"

export default async function StaffLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await auth()

  // Both STAFF and OWNER can access staff routes (owner needs member management, check-in, etc.)
  if (!session || (session.user.role !== "STAFF" && session.user.role !== "OWNER")) {
    redirect("/login")
  }

  return (
    <div className="min-h-screen bg-[var(--bg-base)] text-[var(--text-primary)] font-sans flex flex-col">
      {/* Ambient background glow */}
      <div className="fixed top-[-20%] left-[-10%] w-[40%] h-[40%] rounded-full bg-[var(--accent-primary)]/10 blur-[120px] pointer-events-none" />
      <div className="fixed bottom-[-20%] right-[-10%] w-[50%] h-[50%] rounded-full bg-[var(--accent-primary-end)]/10 blur-[120px] pointer-events-none" />

      <header className="sticky top-6 z-50 mx-4 md:mx-auto w-full max-w-5xl rounded-2xl backdrop-blur-xl bg-white/5 border border-white/10 px-6 py-3 flex justify-between items-center shadow-2xl transition-all duration-300">
        <h1 className="font-bold text-transparent bg-clip-text bg-gradient-to-r from-[var(--accent-primary)] to-[var(--accent-primary-end)] tracking-tight">myGym — Staff</h1>
        
        <nav className="hidden md:flex items-center gap-6">
          <Link href="/members" className="flex items-center gap-2 opacity-70 hover:opacity-100 hover:text-[var(--accent-primary)] transition-all">
            <Users size={18} />
            <span className="text-sm font-medium">Members</span>
          </Link>
          <Link href="/assisted-checkin" className="flex items-center gap-2 opacity-70 hover:opacity-100 hover:text-[var(--accent-primary)] transition-all">
            <UserCheck size={18} />
            <span className="text-sm font-medium">Check-In</span>
          </Link>
          <Link href="/gate" className="flex items-center gap-2 opacity-70 hover:opacity-100 hover:text-[var(--accent-primary)] transition-all">
            <Monitor size={18} />
            <span className="text-sm font-medium">Gate</span>
          </Link>
          <Link href="/redlist" className="flex items-center gap-2 opacity-70 hover:opacity-100 hover:text-[var(--status-danger)] transition-all">
            <ShieldAlert size={18} />
            <span className="text-sm font-medium">Red-List</span>
          </Link>
        </nav>

        <form action={signOutAction}>
          <button type="submit" className="flex items-center gap-2 text-sm text-[var(--text-muted)] hover:text-white transition-all hover:bg-white/5 px-3 py-1.5 rounded-lg">
            <LogOut size={16} />
            <span className="hidden sm:inline">Sign Out</span>
          </button>
        </form>
      </header>

      <main className="flex-1 p-4 md:p-8 relative z-10">
        {children}
      </main>
    </div>
  )
}
