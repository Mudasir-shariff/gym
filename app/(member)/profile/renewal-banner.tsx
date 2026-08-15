import Link from "next/link"

export function RenewalBanner({ expiryDate, isActive }: { expiryDate: Date, isActive: boolean }) {
  const now = new Date()
  const diffTime = expiryDate.getTime() - now.getTime()
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))

  // If they have more than 14 days, don't show the banner
  if (diffDays > 14) return null

  let message = ""
  let colorClass = ""

  if (diffDays < 0) {
    message = `Your membership expired ${Math.abs(diffDays)} days ago.`
    colorClass = "bg-red-500/10 border-red-500/50 text-red-200"
  } else if (diffDays === 0) {
    message = "Your membership expires today!"
    colorClass = "bg-red-500/20 border-red-500 border text-red-100"
  } else if (diffDays <= 3) {
    message = `Your membership expires in ${diffDays} days.`
    colorClass = "bg-orange-500/20 border-orange-500/50 text-orange-200"
  } else {
    message = `Your membership expires in ${diffDays} days.`
    colorClass = "bg-blue-500/10 border-blue-500/30 text-blue-200"
  }

  return (
    <div className={`p-4 rounded-xl border flex flex-col sm:flex-row justify-between items-center gap-4 ${colorClass}`}>
      <div className="font-medium">
        {message}
      </div>
      <Link 
        href="/renew" 
        className="px-6 py-2 bg-white text-black font-bold rounded-full hover:bg-gray-200 transition-colors whitespace-nowrap"
      >
        Renew Now
      </Link>
    </div>
  )
}
