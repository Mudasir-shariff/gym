import { auth } from "@/auth"
import Link from "next/link"
import { redirect } from "next/navigation"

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
    <div className="min-h-screen bg-[var(--bg-base)] flex flex-col">
      <header className="p-4 border-b border-white/5 bg-[var(--bg-surface)] flex justify-between items-center">
        <h1 className="font-bold text-[var(--accent-primary)]">Gym App - Owner Dashboard</h1>
        <nav className="flex items-center gap-4">
          <Link href="/owner/members" className="flex flex-col items-center gap-1 opacity-70 hover:opacity-100 hover:text-[var(--accent-primary)] transition-colors">
            <span className="text-xl">👥</span>
            <span className="text-xs">Members</span>
          </Link>
          <Link href="/owner/payments" className="flex flex-col items-center gap-1 opacity-70 hover:opacity-100 hover:text-[var(--accent-primary)] transition-colors">
            <span className="text-xl">💰</span>
            <span className="text-xs">Payments</span>
          </Link>
          <Link href="/owner/redlist" className="flex flex-col items-center gap-1 opacity-70 hover:opacity-100 hover:text-[var(--accent-primary)] transition-colors">
            <span className="text-xl">🚨</span>
            <span className="text-xs">Red-List</span>
          </Link>
          <Link href="/owner/add-ons" className="flex flex-col items-center gap-1 opacity-70 hover:opacity-100 hover:text-[var(--accent-primary)] transition-colors">
            <span className="text-xl">🛍️</span>
            <span className="text-xs">Add-ons</span>
          </Link>
        </nav>
        <form action={async () => {
          "use server"
          const { signOut } = await import("@/auth")
          await signOut()
        }}>
          <button type="submit" className="text-sm text-[var(--text-muted)] hover:text-white transition-colors">
            Sign Out
          </button>
        </form>
      </header>
      <main className="flex-1 p-4">
        {children}
      </main>
    </div>
  )
}
