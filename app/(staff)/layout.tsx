import { auth } from "@/auth"
import Link from "next/link"
import { redirect } from "next/navigation"

export default async function StaffLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await auth()

  // Staff and Owner might both access staff routes, but for strict MVP spec, only STAFF here
  // (Middleware handles the same rule)
  if (!session || session.user.role !== "STAFF") {
    redirect("/login")
  }

  return (
    <div className="min-h-screen bg-[var(--bg-base)] flex flex-col">
      <header className="p-4 border-b border-white/5 bg-[var(--bg-surface)] flex justify-between items-center">
        <h1 className="font-bold text-[var(--accent-primary)]">Gym App - Staff Terminal</h1>
        <nav className="flex items-center gap-4">
          <Link href="/members" className="text-sm text-[var(--text-secondary)] hover:text-white transition-colors">
            Members
          </Link>
          <Link href="/assisted-checkin" className="text-sm text-[var(--text-secondary)] hover:text-white transition-colors">
            Assisted Check-In
          </Link>
          <Link href="/gate" className="text-sm text-[var(--text-secondary)] hover:text-white transition-colors">
            Gate Display
          </Link>
          <Link href="/redlist" className="text-sm text-[var(--text-secondary)] hover:text-white transition-colors">
            Red-List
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
