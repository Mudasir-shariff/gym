"use server"

import { db } from "@/lib/db"
import { requestOtpSchema } from "./auth.schema"
import bcrypt from "bcryptjs"
import { z } from "zod"

export async function requestOtp(formData: FormData) {
  try {
    const rawData = {
      phone: formData.get("phone") as string,
    }

    const result = requestOtpSchema.safeParse(rawData)
    
    if (!result.success) {
      return { ok: false, error: result.error.errors[0].message }
    }

    const { phone } = result.data

    // Check if user exists before sending OTP (so we don't send OTPs for invalid users)
    const user = await db.user.findUnique({
      where: { phone },
    })

    if (!user) {
      // For security, you might want to return "OTP Sent" anyway to prevent phone enumeration,
      // but for this gym app, it's fine to tell them they aren't registered.
      return { ok: false, error: "Phone number not registered. Please contact the front desk." }
    }

    // Generate a 6 digit code
    const code = Math.floor(100000 + Math.random() * 900000).toString()
    
    // Hash the code
    const codeHash = await bcrypt.hash(code, 10)

    // Set expiry to 5 minutes from now
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000)

    // Invalidate any active OTPs for this phone
    await db.otpCode.updateMany({
      where: {
        phone,
        consumed: false,
      },
      data: {
        consumed: true,
      },
    })

    // Save to database
    await db.otpCode.create({
      data: {
        phone,
        codeHash,
        expiresAt,
      },
    })

    // In a real app, send this code via WhatsApp/SMS
    // For now, as per Spec 02, we mock it via console.log
    console.log(`\n\n========== OTP MOCK ==========\nSending OTP to ${phone}: ${code}\n==============================\n\n`)

    return { ok: true, data: { message: "OTP sent successfully" } }

  } catch (error) {
    console.error("Error in requestOtp:", error)
    return { ok: false, error: "An unexpected error occurred" }
  }
}
