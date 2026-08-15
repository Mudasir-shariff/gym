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
    <main className="min-h-screen bg-[var(--bg-base)] flex flex-col items-center justify-center relative overflow-hidden">
      {/* Decorative ambient background glows */}
      <div className="absolute top-[-20%] left-[-10%] w-[60%] h-[60%] rounded-full bg-[var(--accent-primary)]/10 blur-[140px] pointer-events-none" />
      <div className="absolute bottom-[-20%] right-[-10%] w-[60%] h-[60%] rounded-full bg-[var(--accent-primary-end)]/10 blur-[140px] pointer-events-none" />

      <div className="card-surface p-10 md:p-14 rounded-[2rem] max-w-lg w-full text-center space-y-8 relative z-10 mx-4 border border-white/10 shadow-2xl">
        <div>
          <div className="w-16 h-16 mx-auto bg-gradient-to-br from-[var(--accent-primary)] to-[var(--accent-primary-end)] rounded-2xl flex items-center justify-center shadow-lg shadow-[var(--accent-primary)]/20 mb-6">
            <svg className="w-8 h-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
          </div>
          <h1 className="text-4xl md:text-5xl font-black text-transparent bg-clip-text bg-gradient-to-br from-white to-white/60 tracking-tight mb-4">
            Iron Temple
          </h1>
          <p className="text-lg text-[var(--text-muted)]">
            Advanced retention intelligence and operational command center.
          </p>
        </div>
        
        <Link 
          href="/login" 
          className="group relative inline-flex items-center justify-center gap-2 px-8 py-4 w-full bg-white text-black rounded-xl font-bold tracking-wide hover:scale-[1.02] transition-all overflow-hidden"
        >
          <span className="relative z-10">Access Command Center</span>
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-black/10 to-transparent -translate-x-[200%] group-hover:translate-x-[200%] transition-transform duration-700" />
        </Link>
      </div>
    </main>
  );
}
