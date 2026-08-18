import { auth } from "@/auth"
import { db } from "@/lib/db"
import { redirect } from "next/navigation"
import Link from "next/link"
import { 
  Zap, AlertTriangle, CalendarRange, Users, CheckCircle2, 
  Activity, TrendingUp, ShieldAlert, CreditCard, ShoppingBag
} from "lucide-react"

export default async function OwnerDashboard() {
  const session = await auth()
  if (!session || session.user.role !== "OWNER") redirect("/login")

  const now = new Date()
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)
  
  const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
  
  const sevenDaysFromNow = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000)

  const [
    paymentsToVerify,
    openNoShows,
    renewalsDue,
    activeMembersCount,
    todayCheckIns,
    sevenDayActiveAttendances,
    thirtyDayActiveAttendances,
    returnedMembers,
    contactedMembers,
    renewalRevenueRaw,
    addOnRevenueRaw,
    renewedLast30Days,
    expiredLast30Days,
    onTimeRenewals,
    membersWithAddons
  ] = await Promise.all([
    // 1. Payments to Verify
    db.payment.count({ where: { status: "PENDING_VERIFICATION" } }),
    
    // 2. Open No-shows
    db.noShowCase.count({ where: { status: { in: ["OPEN", "CONTACTED", "FOLLOW_UP_DUE"] } } }),
    
    // 3. Renewals Due (7 Days)
    db.membership.count({ where: { status: "ACTIVE", expiryDate: { lte: sevenDaysFromNow, gte: now } } }),
    
    // 4. Active Members
    db.member.count({ where: { status: "ACTIVE" } }),
    
    // 5. Today's Check-ins
    db.attendance.count({ where: { checkInAt: { gte: startOfToday } } }),
    
    // 6. 7-Day Active Members (distinct)
    db.attendance.groupBy({ by: ["memberId"], where: { checkInAt: { gte: sevenDaysAgo } } }).then(res => res.length),

    // 7. 30-Day Active Members (distinct)
    db.attendance.groupBy({ by: ["memberId"], where: { checkInAt: { gte: thirtyDaysAgo } } }).then(res => res.length),
    
    // 8. Members Returned (this month)
    db.noShowCase.count({ where: { status: "RETURNED", updatedAt: { gte: startOfMonth } } }),

    // 9. Contacted/Resolved No-shows (this month, for recovery rate)
    db.noShowCase.count({ where: { status: { in: ["CONTACTED", "RETURNED", "FOLLOW_UP_DUE"] }, updatedAt: { gte: startOfMonth } } }),
    
    // 10. Renewal Revenue (this month)
    db.payment.aggregate({
      _sum: { amountPaise: true },
      where: { status: "PAID", verifiedAt: { gte: startOfMonth }, renewalOrders: { some: {} } }
    }),
    
    // 11. Add-on Revenue (this month)
    db.payment.aggregate({
      _sum: { amountPaise: true },
      where: { status: "PAID", verifiedAt: { gte: startOfMonth }, addOnOrders: { some: {} } }
    }),

    // 12. Renewed Memberships (last 30 days)
    db.renewalOrder.count({ where: { status: "PAID", createdAt: { gte: thirtyDaysAgo } } }),

    // 13. Expired Memberships (last 30 days)
    db.membership.count({ where: { status: "EXPIRED", expiryDate: { gte: thirtyDaysAgo } } }),

    // 14. On-time renewals (last 30 days)
    // We approximate this by checking if the membership is currently ACTIVE and was renewed recently
    db.membership.count({ where: { status: "ACTIVE", updatedAt: { gte: thirtyDaysAgo } } }),

    // 15. Members who bought add-ons
    db.addOnOrder.groupBy({ by: ["memberId"], where: { status: { in: ["ACTIVE", "COMPLETED", "PAID"] } } }).then(res => res.length)
  ])

  const renewalRevenue = (renewalRevenueRaw._sum.amountPaise || 0) / 100
  const addOnRevenue = (addOnRevenueRaw._sum.amountPaise || 0) / 100

  // Retention Metrics calculations
  const attendanceActivityRate = activeMembersCount > 0 ? (thirtyDayActiveAttendances / activeMembersCount) * 100 : 0
  const noShowRecoveryRate = contactedMembers > 0 ? (returnedMembers / contactedMembers) * 100 : 0
  const totalEligibleRenewals = renewedLast30Days + expiredLast30Days
  const renewalRate = totalEligibleRenewals > 0 ? (renewedLast30Days / totalEligibleRenewals) * 100 : 0
  const onTimeRenewalRate = renewedLast30Days > 0 ? (onTimeRenewals / renewedLast30Days) * 100 : 0
  const addOnConversionRate = activeMembersCount > 0 ? (membersWithAddons / activeMembersCount) * 100 : 0

  return (
    <div className="w-full max-w-7xl mx-auto space-y-10 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-white to-white/60 tracking-tight">Overview</h1>
          <p className="text-[var(--text-muted)] mt-2">Your gym's real-time performance and retention metrics.</p>
        </div>
        <div className="flex items-center gap-3 bg-white/5 border border-white/10 rounded-full px-4 py-2 backdrop-blur-md">
          <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
          <span className="text-sm font-medium text-white/80">Live Data Sync</span>
        </div>
      </div>

      {/* Primary Action Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <Link href="/payments" className="group card-surface p-6 relative overflow-hidden flex flex-col justify-between h-40">
          <div className="absolute top-0 right-0 w-32 h-32 bg-yellow-500/10 rounded-full blur-3xl group-hover:bg-yellow-500/20 transition-colors" />
          <div className="flex justify-between items-start relative z-10">
            <h3 className="font-semibold text-yellow-400 flex items-center gap-2">
              <Zap size={18} className="fill-yellow-500/20" /> Payments to Verify
            </h3>
          </div>
          <div className="relative z-10">
            <div className="text-5xl font-black text-white tracking-tighter">{paymentsToVerify}</div>
            <p className="text-sm text-yellow-400/80 mt-1 font-medium">Requires immediate action</p>
          </div>
        </Link>

        <Link href="/owner-redlist" className="group card-surface p-6 relative overflow-hidden flex flex-col justify-between h-40 border-[var(--status-danger)]/30">
          <div className="absolute top-0 right-0 w-32 h-32 bg-[var(--status-danger)]/10 rounded-full blur-3xl group-hover:bg-[var(--status-danger)]/20 transition-colors" />
          <div className="flex justify-between items-start relative z-10">
            <h3 className="font-semibold text-[var(--status-danger)] flex items-center gap-2">
              <AlertTriangle size={18} className="fill-[var(--status-danger)]/20" /> Open No-Shows
            </h3>
          </div>
          <div className="relative z-10">
            <div className="text-5xl font-black text-white tracking-tighter">{openNoShows}</div>
            <p className="text-sm text-[var(--status-danger)]/80 mt-1 font-medium">Members at risk of churning</p>
          </div>
        </Link>

        <Link href="/members?filter=expiring" className="group card-surface p-6 relative overflow-hidden flex flex-col justify-between h-40 border-[var(--accent-primary)]/30">
          <div className="absolute top-0 right-0 w-32 h-32 bg-[var(--accent-primary)]/10 rounded-full blur-3xl group-hover:bg-[var(--accent-primary)]/20 transition-colors" />
          <div className="flex justify-between items-start relative z-10">
            <h3 className="font-semibold text-[var(--accent-primary)] flex items-center gap-2">
              <CalendarRange size={18} /> Renewals Due (7 Days)
            </h3>
          </div>
          <div className="relative z-10">
            <div className="text-5xl font-black text-white tracking-tighter">{renewalsDue}</div>
            <p className="text-sm text-[var(--accent-primary)]/80 mt-1 font-medium">Upcoming expirations</p>
          </div>
        </Link>
      </div>

      {/* Secondary Metrics */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        <Link href="/members" className="card-surface p-5 hover:bg-white/5 group">
          <Users size={20} className="text-[var(--text-muted)] mb-3 group-hover:text-white transition-colors" />
          <h3 className="text-sm font-medium text-[var(--text-muted)]">Active Members</h3>
          <div className="mt-1 text-2xl font-bold text-white">{activeMembersCount}</div>
        </Link>

        <div className="card-surface p-5">
          <CheckCircle2 size={20} className="text-[var(--text-muted)] mb-3" />
          <h3 className="text-sm font-medium text-[var(--text-muted)]">Today's Check-ins</h3>
          <div className="mt-1 text-2xl font-bold text-white">{todayCheckIns}</div>
        </div>

        <div className="card-surface p-5">
          <Activity size={20} className="text-[var(--text-muted)] mb-3" />
          <h3 className="text-sm font-medium text-[var(--text-muted)]">7-Day Active</h3>
          <div className="mt-1 text-2xl font-bold text-white">{sevenDayActiveAttendances}</div>
        </div>

        <div className="card-surface p-5 relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-green-500/5 to-transparent pointer-events-none" />
          <CreditCard size={20} className="text-green-400 mb-3" />
          <h3 className="text-sm font-medium text-green-400/80">Monthly Renewals</h3>
          <div className="mt-1 text-2xl font-bold text-white tabular-nums tracking-tight">₹{renewalRevenue.toLocaleString()}</div>
        </div>

        <div className="card-surface p-5 relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 to-transparent pointer-events-none" />
          <ShoppingBag size={20} className="text-blue-400 mb-3" />
          <h3 className="text-sm font-medium text-blue-400/80">Monthly Add-ons</h3>
          <div className="mt-1 text-2xl font-bold text-white tabular-nums tracking-tight">₹{addOnRevenue.toLocaleString()}</div>
        </div>
      </div>

      {/* Retention Engine */}
      <div>
        <div className="flex items-center gap-3 mb-6">
          <TrendingUp className="text-[var(--accent-primary)]" />
          <h2 className="text-2xl font-bold tracking-tight text-white">Retention Engine</h2>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="card-surface p-6 flex flex-col justify-between">
            <div>
              <h4 className="text-xs font-bold text-[var(--text-muted)] uppercase tracking-widest mb-1">Activity Rate (30d)</h4>
              <p className="text-sm text-[var(--text-muted)] leading-relaxed">Active members who visited &ge;1 time</p>
            </div>
            <div className="mt-6 flex items-baseline gap-2">
              <span className="text-4xl font-black text-white tracking-tighter">{attendanceActivityRate.toFixed(1)}</span>
              <span className="text-xl font-bold text-[var(--accent-primary)]">%</span>
            </div>
          </div>

          <div className="card-surface p-6 flex flex-col justify-between">
            <div>
              <h4 className="text-xs font-bold text-[var(--text-muted)] uppercase tracking-widest mb-1">No-show Recovery</h4>
              <p className="text-sm text-[var(--text-muted)] leading-relaxed">Red-list members successfully returned</p>
            </div>
            <div className="mt-6 flex items-baseline gap-2">
              <span className="text-4xl font-black text-white tracking-tighter">{noShowRecoveryRate.toFixed(1)}</span>
              <span className="text-xl font-bold text-[var(--accent-primary)]">%</span>
            </div>
          </div>

          <div className="card-surface p-6 flex flex-col justify-between relative overflow-hidden border-[var(--accent-primary)]/20">
            <div className="absolute bottom-0 right-0 w-24 h-24 bg-[var(--accent-primary)]/10 rounded-tl-full" />
            <div>
              <h4 className="text-xs font-bold text-[var(--text-muted)] uppercase tracking-widest mb-1">Renewal Rate (30d)</h4>
              <p className="text-sm text-[var(--text-muted)] leading-relaxed">Expiring members who renewed</p>
            </div>
            <div className="mt-6 flex items-baseline gap-2 relative z-10">
              <span className="text-4xl font-black text-white tracking-tighter">{renewalRate.toFixed(1)}</span>
              <span className="text-xl font-bold text-[var(--accent-primary)]">%</span>
            </div>
          </div>

          <div className="card-surface p-6 flex flex-col justify-between">
            <div>
              <h4 className="text-xs font-bold text-[var(--text-muted)] uppercase tracking-widest mb-1">Add-on Conversion</h4>
              <p className="text-sm text-[var(--text-muted)] leading-relaxed">Members who bought an add-on</p>
            </div>
            <div className="mt-6 flex items-baseline gap-2">
              <span className="text-4xl font-black text-white tracking-tighter">{addOnConversionRate.toFixed(1)}</span>
              <span className="text-xl font-bold text-[var(--accent-primary)]">%</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
