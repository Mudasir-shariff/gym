import { auth } from "@/auth"
import Link from "next/link"
import { redirect } from "next/navigation"
import { LayoutDashboard, Users, CreditCard, AlertTriangle, ShoppingBag, LogOut, ClipboardList, ScanLine } from "lucide-react"
import { signOutAction } from "@/app/actions/auth-actions"

export default async function OwnerLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await auth()

  if (!session || session.user.role !== "OWNER") {
    redirect("/login")
  }

  return (
    <div className="min-h-screen bg-[var(--bg-base)] flex flex-col font-sans relative">
      {/* Decorative ambient background glows */}
      <div className="fixed top-[-20%] left-[-10%] w-[50%] h-[50%] rounded-full bg-[var(--accent-primary)]/10 blur-[120px] pointer-events-none" />
      <div className="fixed bottom-[-20%] right-[-10%] w-[50%] h-[50%] rounded-full bg-[var(--accent-primary-end)]/10 blur-[120px] pointer-events-none" />

      <header className="sticky top-6 z-50 mx-4 md:mx-auto w-full max-w-5xl rounded-2xl backdrop-blur-xl bg-white/5 border border-white/10 px-6 py-3 flex justify-between items-center shadow-2xl transition-all duration-300">
        <h1 className="font-bold text-transparent bg-clip-text bg-gradient-to-r from-[var(--accent-primary)] to-[var(--accent-primary-end)] tracking-tight">myGym</h1>
        
        <nav className="hidden md:flex items-center gap-6">
          <Link href="/owner" className="flex items-center gap-2 opacity-70 hover:opacity-100 hover:text-[var(--accent-primary)] transition-all">
            <LayoutDashboard size={18} />
            <span className="text-sm font-medium">Dashboard</span>
          </Link>
          <Link href="/members" className="flex items-center gap-2 opacity-70 hover:opacity-100 hover:text-[var(--accent-primary)] transition-all">
            <Users size={18} />
            <span className="text-sm font-medium">Members</span>
          </Link>
          <Link href="/payments" className="flex items-center gap-2 opacity-70 hover:opacity-100 hover:text-[var(--accent-primary)] transition-all">
            <CreditCard size={18} />
            <span className="text-sm font-medium">Payments</span>
          </Link>
          <Link href="/owner-redlist" className="flex items-center gap-2 opacity-70 hover:opacity-100 hover:text-[var(--accent-danger)] transition-all">
            <AlertTriangle size={18} />
            <span className="text-sm font-medium">Red-List</span>
          </Link>
          <Link href="/manage-addons" className="flex items-center gap-2 opacity-70 hover:opacity-100 hover:text-[var(--accent-primary)] transition-all">
            <ShoppingBag size={18} />
            <span className="text-sm font-medium">Add-ons</span>
          </Link>
          <Link href="/plans" className="flex items-center gap-2 opacity-70 hover:opacity-100 hover:text-[var(--accent-primary)] transition-all">
            <ClipboardList size={18} />
            <span className="text-sm font-medium">Plans</span>
          </Link>
          <Link href="/gate" className="flex items-center gap-2 opacity-70 hover:opacity-100 hover:text-[var(--accent-primary)] transition-all">
            <ScanLine size={18} />
            <span className="text-sm font-medium">Gate</span>
          </Link>
        </nav>

        <form action={signOutAction}>
          <button type="submit" className="flex items-center gap-2 text-sm text-[var(--text-muted)] hover:text-white transition-all hover:bg-white/5 px-3 py-1.5 rounded-lg">
            <LogOut size={16} />
            <span className="hidden sm:inline">Sign Out</span>
          </button>
        </form>
      </header>

      {/* Mobile nav indicator since we hid labels on md */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-50 backdrop-blur-xl bg-black/60 border-t border-white/10 px-4 py-3 flex justify-between items-center pb-safe">
        <Link href="/owner" className="p-2 opacity-70 hover:opacity-100 hover:text-[var(--accent-primary)] transition-all"><LayoutDashboard size={24} /></Link>
        <Link href="/members" className="p-2 opacity-70 hover:opacity-100 hover:text-[var(--accent-primary)] transition-all"><Users size={24} /></Link>
        <Link href="/payments" className="p-2 opacity-70 hover:opacity-100 hover:text-[var(--accent-primary)] transition-all"><CreditCard size={24} /></Link>
        <Link href="/owner-redlist" className="p-2 opacity-70 hover:opacity-100 hover:text-red-400 transition-all"><AlertTriangle size={24} /></Link>
        <Link href="/manage-addons" className="p-2 opacity-70 hover:opacity-100 hover:text-[var(--accent-primary)] transition-all"><ShoppingBag size={24} /></Link>
      </nav>

      <main className="flex-1 p-4 md:p-8 relative z-10 md:pt-12 pb-24 md:pb-8">
        {children}
      </main>
    </div>
  )
}
