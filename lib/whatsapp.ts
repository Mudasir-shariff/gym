import { db } from "./db"

export type MessageTemplate = 
  | "NO_SHOW_CARE"
  | "RENEWAL_REMINDER"
  | "PAYMENT_SUCCESS"
  | "PAYMENT_FAILED"
  | "STREAK_ACHIEVED"
  | "PT_SESSION_REMINDER"
  | "OWNER_SUMMARY"
  | "DATA_ALERT"

export async function sendWhatsAppMessage(
  memberId: string,
  template: MessageTemplate,
  data: Record<string, any>,
  type: "TRANSACTIONAL" | "MARKETING" = "TRANSACTIONAL"
) {
  // 1. Fetch member to check consent
  const member = await db.member.findUnique({
    where: { id: memberId }
  })

  if (!member) {
    console.error(`[WhatsApp] Failed to send: Member ${memberId} not found`)
    return false
  }

  // 2. Enforce consent
  if (type === "TRANSACTIONAL" && !member.serviceMessageConsent) {
    console.log(`[WhatsApp] Skipped ${template} for ${member.name}: serviceMessageConsent is false.`)
    return false
  }
  if (type === "MARKETING" && !member.marketingConsent) {
    console.log(`[WhatsApp] Skipped ${template} for ${member.name}: marketingConsent is false.`)
    return false
  }

  // 3. Compose message from templates
  let messageContent = ""
  switch (template) {
    case "NO_SHOW_CARE":
      messageContent = `Hi ${member.name}, we missed you at the gym! Everything okay? Let us know if you need help getting back on track.`
      break
    case "RENEWAL_REMINDER":
      messageContent = `Hi ${member.name}, your gym membership expires on ${data.expiryDate}. Please renew to keep your streak going!`
      break
    case "PAYMENT_SUCCESS":
      messageContent = `Hi ${member.name}, we received your payment of ₹${data.amount}. Your ${data.itemName} is now active. Receipt ID: ${data.receiptId}`
      break
    case "PAYMENT_FAILED":
      messageContent = `Hi ${member.name}, your recent payment could not be verified. Please contact staff to resolve this.`
      break
    case "STREAK_ACHIEVED":
      messageContent = `Congratulations ${member.name}! You hit a ${data.streak} day streak! Keep it up! 🔥`
      break
    case "PT_SESSION_REMINDER":
      messageContent = `Hi ${member.name}, reminder: you have a PT session tomorrow at ${data.time}.`
      break
    case "OWNER_SUMMARY":
      messageContent = `Daily Summary: ${data.checkins} check-ins, ₹${data.revenue} collected, ${data.newNoShows} new no-shows.`
      break
    case "DATA_ALERT":
      messageContent = `Data Alert: ${data.issue}`
      break
    default:
      messageContent = `Notification: ${JSON.stringify(data)}`
  }

  // 4. Log to DB
  await db.notification.create({
    data: {
      memberId: member.id,
      channel: "WHATSAPP",
      templateKey: template,
      status: "SENT",
      scheduledAt: new Date()
    }
  })

  // 5. Mock send to WhatsApp API
  console.log(`\n========================================`)
  console.log(`📱 [WHATSAPP API STUB] => To: ${member.phone}`)
  console.log(`Template: ${template} | Type: ${type}`)
  console.log(`Message: ${messageContent}`)
  console.log(`========================================\n`)

  return true
}
