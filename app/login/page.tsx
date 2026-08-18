import { LoginForm } from "./login-form"
import { Suspense } from "react"

export default function LoginPage() {
  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-[var(--bg-base)]">
      <Suspense fallback={<div className="animate-pulse w-96 h-96 bg-white/5 rounded-[2rem]"></div>}>
        <LoginForm />
      </Suspense>
    </div>
  )
}
