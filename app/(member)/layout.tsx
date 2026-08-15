import { auth } from "@/auth"
import Link from "next/link"
import { redirect } from "next/navigation"

export default async function MemberLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await auth()

  if (!session || session.user.role !== "MEMBER") {
    redirect("/login")
  }

  return (
    <div className="min-h-screen bg-[var(--bg-base)] flex flex-col">
      <header className="p-4 border-b border-white/5 bg-[var(--bg-surface)] flex justify-between items-center">
        <h1 className="font-bold text-[var(--accent-primary)]">Gym App - Member</h1>
        <nav className="flex items-center gap-6">
          <Link href="/profile" className="text-[var(--text-secondary)] hover:text-white transition-colors">
            Profile
          </Link>
          <Link href="/add-ons" className="text-[var(--text-secondary)] hover:text-white transition-colors">
            Add-ons
          </Link>
          <Link href="/checkin" className="text-[var(--accent-primary)] font-bold hover:text-white transition-colors">
            Scan QR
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
