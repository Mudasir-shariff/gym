import crypto from "crypto"

// We use a fallback secret if not defined, but in production this should be in .env
const QR_SECRET = process.env.AUTH_SECRET || "fallback_secret_for_development_only_12345"

export interface QrPayload {
  i: string // qrSessionId
  e: number // expiry timestamp (ms)
}

/**
 * Generates a signed token string for the QR code.
 * The payload is base64 encoded JSON, followed by a dot, followed by the HMAC signature.
 */
export function signQrToken(payload: QrPayload): string {
  const dataStr = Buffer.from(JSON.stringify(payload)).toString("base64url")
  const hmac = crypto.createHmac("sha256", QR_SECRET).update(dataStr).digest("base64url")
  return `${dataStr}.${hmac}`
}

/**
 * Verifies a signed QR token string.
 * Returns the parsed payload if valid and not expired, otherwise throws an error.
 */
export function verifyQrToken(token: string): QrPayload {
  const parts = token.split(".")
  if (parts.length !== 2) {
    throw new Error("Invalid token format")
  }

  const [dataStr, signature] = parts

  const expectedSignature = crypto.createHmac("sha256", QR_SECRET).update(dataStr).digest("base64url")
  
  if (signature !== expectedSignature) {
    throw new Error("Invalid token signature")
  }

  const payload = JSON.parse(Buffer.from(dataStr, "base64url").toString("utf-8")) as QrPayload
  
  if (Date.now() > payload.e) {
    throw new Error("Token expired")
  }

  return payload
}
