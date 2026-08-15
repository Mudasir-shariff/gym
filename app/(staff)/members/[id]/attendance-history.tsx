import { db } from "@/lib/db"

export async function AttendanceHistory({ memberId }: { memberId: string }) {
  const attendances = await db.attendance.findMany({
    where: { memberId },
    orderBy: { checkInAt: "desc" },
    take: 50 // Show last 50 check-ins
  })

  if (attendances.length === 0) {
    return <p className="text-[var(--text-muted)] text-sm py-4">No attendance records found.</p>
  }

  return (
    <div className="space-y-4">
      {attendances.map(record => (
        <div key={record.id} className="flex justify-between items-center bg-black/40 border border-white/5 p-3 rounded-lg">
          <div>
            <p className="font-bold text-sm">{record.checkInAt.toLocaleDateString()} at {record.checkInAt.toLocaleTimeString()}</p>
            <div className="flex items-center gap-2 mt-1">
              {record.source === "QR" ? (
                <span className="text-xs text-green-400 bg-green-400/10 px-2 py-0.5 rounded border border-green-400/20">QR Scan</span>
              ) : (
                <span className="text-xs text-blue-400 bg-blue-400/10 px-2 py-0.5 rounded border border-blue-400/20">Assisted</span>
              )}
              {record.correctionReason && (
                <span className="text-xs text-[var(--text-muted)]">Reason: {record.correctionReason}</span>
              )}
            </div>
          </div>
          {record.staffActorId && (
            <div className="text-xs text-[var(--text-muted)] text-right">
              Staff ID:<br/><span className="font-mono">{record.staffActorId.slice(-6)}</span>
            </div>
          )}
        </div>
      ))}
    </div>
  )
}
