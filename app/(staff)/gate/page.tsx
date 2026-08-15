import { QrDisplay } from "./qr-display"

export default function GatePage() {
  return (
    <div className="min-h-[80vh] flex flex-col items-center justify-center p-8">
      <div className="text-center mb-12 space-y-4">
        <h1 className="text-5xl font-heading font-black text-white tracking-tight">
          IRON TEMPLE FITNESS
        </h1>
        <h2 className="text-2xl text-[var(--accent-primary)] font-bold tracking-widest uppercase">
          Gate Check-in
        </h2>
      </div>

      <QrDisplay />
    </div>
  )
}
