import { z } from "zod"

export const requestOtpSchema = z.object({
  phone: z.string().min(10, "Phone number must be at least 10 characters").max(15, "Phone number is too long"),
})

export type RequestOtpInput = z.infer<typeof requestOtpSchema>
