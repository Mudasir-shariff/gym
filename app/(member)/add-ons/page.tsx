import { auth } from "@/auth"
import { db } from "@/lib/db"
import Link from "next/link"
import { redirect } from "next/navigation"

export default async function AddOnsCataloguePage() {
  const session = await auth()
  if (!session || session.user.role !== "MEMBER") redirect("/login")

  const addOns = await db.addOn.findMany({
    where: { active: true },
    orderBy: { createdAt: "desc" }
  })

  const ptAddOns = addOns.filter(a => a.type === "PT")
  const dietAddOns = addOns.filter(a => a.type === "DIET")
  const supplementAddOns = addOns.filter(a => a.type === "SUPPLEMENT")

  const renderSection = (title: string, items: typeof addOns) => {
    if (items.length === 0) return null
    return (
      <div className="mb-12">
        <h2 className="text-2xl font-bold font-heading mb-6 text-white border-b border-white/10 pb-2">{title}</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {items.map(item => (
            <div key={item.id} className="card-surface p-6 rounded-xl border border-white/5 flex flex-col hover:border-white/20 transition-colors">
              <div className="flex-1">
                <h3 className="text-xl font-bold text-[var(--accent-primary)] mb-2">{item.title}</h3>
                <div className="text-sm text-[var(--text-muted)] space-y-1 mb-4">
                  {item.sessionCount && <p>📦 {item.sessionCount} Sessions</p>}
                  {item.validityDays && <p>⏳ Valid for {item.validityDays} days</p>}
                  {item.capacity !== null && <p>🛒 Stock: {item.capacity > 0 ? item.capacity : <span className="text-red-400">Out of stock</span>}</p>}
                  {item.qualifiedBy && <p className="text-blue-300 mt-2 bg-blue-500/10 p-2 rounded text-xs border border-blue-500/20">🩺 Prescribed by {item.qualifiedBy}</p>}
                </div>
              </div>
              <div className="mt-4 pt-4 border-t border-white/10 flex items-center justify-between">
                <span className="text-2xl font-black">₹{(item.pricePaise / 100).toFixed(2)}</span>
                {item.capacity !== 0 ? (
                  <Link 
                    href={`/add-ons/buy/${item.id}`}
                    className="btn-primary py-2 px-6 rounded-lg font-bold"
                  >
                    Buy
                  </Link>
                ) : (
                  <span className="text-red-400 font-bold px-4 py-2 bg-red-500/10 rounded">Out of Stock</span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-6xl mx-auto space-y-8 p-4">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold font-heading text-[var(--accent-primary)]">Add-ons</h1>
          <p className="text-[var(--text-muted)]">Personal training, diet plans, and supplements.</p>
        </div>
        <Link href="/add-ons/my-orders" className="text-sm border border-white/20 px-4 py-2 rounded-lg hover:bg-white/5 transition-colors">
          My Purchases
        </Link>
      </div>

      {renderSection("Personal Training (PT)", ptAddOns)}
      {renderSection("Diet Plans", dietAddOns)}
      {renderSection("Supplements", supplementAddOns)}

      {addOns.length === 0 && (
        <div className="text-center py-20 text-[var(--text-muted)]">
          No add-ons available at the moment.
        </div>
      )}
    </div>
  )
}
