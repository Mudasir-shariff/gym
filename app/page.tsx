import { auth } from "@/auth"
import { redirect } from "next/navigation"
import Link from "next/link"

export default async function Home() {
  const session = await auth()

  if (session?.user) {
    const role = session.user.role?.toLowerCase()
    redirect(`/${role}`)
  }

  return (
    <main className="min-h-screen p-8 bg-[var(--bg-base)] flex flex-col items-center justify-center">
      <div className="card-surface p-8 rounded-2xl max-w-lg w-full text-center space-y-6">
        <h1 className="text-3xl font-bold text-[var(--accent-primary)]">Iron Temple Fitness</h1>
        <p className="text-[var(--text-secondary)]">Welcome to the gym retention system.</p>
        
        <Link 
          href="/login" 
          className="inline-block px-8 py-3 bg-[var(--accent-primary)] text-white rounded-lg font-semibold hover:opacity-90 transition-opacity"
        >
          Sign In
        </Link>
      </div>
    </main>
  );
}
