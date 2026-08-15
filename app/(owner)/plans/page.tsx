import { db } from "@/lib/db"
import { PlanForm, PlanToggle } from "./plan-components"
import { Plan } from "@prisma/client"

export default async function PlansPage() {
  const plans = await db.plan.findMany({
    orderBy: { active: "desc" }
  })

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold font-heading">Membership Plans</h2>
        <PlanForm />
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {plans.map((plan: Plan) => (
          <div key={plan.id} className={`card-surface p-5 rounded-xl border border-white/5 flex flex-col justify-between ${!plan.active && "opacity-50"}`}>
            <div>
              <div className="flex justify-between items-start mb-2">
                <h3 className="font-bold text-lg">{plan.name}</h3>
                {plan.active ? (
                  <span className="chip-active text-xs px-2 py-1 rounded-full">Active</span>
                ) : (
                  <span className="chip-muted text-xs px-2 py-1 rounded-full">Inactive</span>
                )}
              </div>
              
              <div className="space-y-1 text-sm text-[var(--text-secondary)]">
                <p>Duration: <span className="text-white">{plan.durationMonths} months</span></p>
                <p>Price: <span className="text-white tabular-nums">₹{plan.basePricePaise / 100}</span></p>
              </div>
            </div>
            
            <div className="mt-6 pt-4 border-t border-white/5 flex justify-end">
              <PlanToggle planId={plan.id} isActive={plan.active} />
            </div>
          </div>
        ))}
        {plans.length === 0 && (
          <div className="col-span-full p-8 text-center text-[var(--text-muted)] border border-dashed border-white/10 rounded-xl">
            No plans created yet.
          </div>
        )}
      </div>
    </div>
  )
}
