import { whoAmI } from "@/app/actions/user"

export default async function StaffDashboard() {
  const user = await whoAmI()

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold">Welcome Staff!</h2>
      <div className="p-4 rounded-lg bg-[var(--bg-surface)] font-mono text-sm">
        <p>Your session details verified by Server Action:</p>
        <pre className="mt-2 text-yellow-400">
          {JSON.stringify(user, null, 2)}
        </pre>
      </div>
    </div>
  )
}
