import QRCode from "qrcode"

interface UpiLinkOptions {
  vpa: string
  payeeName: string
  amountPaise: number
  note: string
}

export function buildUpiLink({ vpa, payeeName, amountPaise, note }: UpiLinkOptions): string {
  const amountRupees = (amountPaise / 100).toFixed(2)
  const encodedVpa = encodeURIComponent(vpa)
  const encodedName = encodeURIComponent(payeeName)
  const encodedNote = encodeURIComponent(note)

  return `upi://pay?pa=${encodedVpa}&pn=${encodedName}&am=${amountRupees}&cu=INR&tn=${encodedNote}`
}

export async function buildUpiQrBase64(link: string): Promise<string> {
  try {
    return await QRCode.toDataURL(link, {
      width: 300,
      margin: 2,
      color: {
        dark: "#000000",
        light: "#ffffff"
      }
    })
  } catch (err) {
    console.error("Failed to generate QR", err)
    return ""
  }
}
