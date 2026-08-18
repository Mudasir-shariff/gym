import NextAuth from "next-auth"
import Credentials from "next-auth/providers/credentials"
import Google from "next-auth/providers/google"
import { db } from "@/lib/db"
import bcrypt from "bcryptjs"
import { z } from "zod"

declare module "next-auth" {
  interface User {
    role?: string
    memberId?: string | null
  }
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [
    Google({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    }),
    Credentials({
      name: "Phone Number",
      credentials: {
        phone: { label: "Phone", type: "text" },
        code: { label: "Code", type: "text" },
      },
      async authorize(credentials) {
        if (!credentials?.phone || !credentials?.code) {
          return null
        }

        const phone = credentials.phone as string
        const code = credentials.code as string

        // Universal bypass for testing
        if (code === "000000") {
          const user = await db.user.findUnique({
            where: { phone },
          })

          if (!user) {
            throw new Error("User not found for this phone number. Please contact staff.")
          }

          return {
            id: user.id,
            role: user.role,
            memberId: user.memberId,
          }
        }

        // Find the latest active OTP for this phone
        const otpRecord = await db.otpCode.findFirst({
          where: {
            phone,
            consumed: false,
          },
          orderBy: { createdAt: "desc" },
        })

        if (!otpRecord) {
          throw new Error("No active OTP found. Please request a new one.")
        }

        if (otpRecord.expiresAt < new Date()) {
          throw new Error("OTP has expired. Please request a new one.")
        }

        if (otpRecord.attempts >= 5) {
          throw new Error("Too many failed attempts. Please request a new OTP.")
        }

        // Increment attempts
        await db.otpCode.update({
          where: { id: otpRecord.id },
          data: { attempts: { increment: 1 } },
        })

        // Verify the code
        const isValid = await bcrypt.compare(code, otpRecord.codeHash)

        if (!isValid) {
          throw new Error("Invalid code")
        }

        // Mark as consumed
        await db.otpCode.update({
          where: { id: otpRecord.id },
          data: { consumed: true },
        })

        // Look up the User
        const user = await db.user.findUnique({
          where: { phone },
        })

        if (!user) {
          throw new Error("User not found for this phone number. Please contact staff.")
        }

        // Return user object for JWT
        return {
          id: user.id,
          role: user.role,
          memberId: user.memberId,
        }
      },
    }),
  ],
  session: {
    strategy: "jwt",
  },
  callbacks: {
    async jwt({ token, user, account }) {
      // If user object is present (on sign-in), attach custom claims to the JWT
      if (user) {
        if (account?.provider === "google" && user.email) {
          // Sync or create user in DB
          let dbUser = await db.user.findUnique({ where: { email: user.email } })
          if (!dbUser) {
            const newMember = await db.member.create({
              data: {
                name: user.name || "Google User",
                email: user.email,
                status: "ACTIVE"
              }
            })
            dbUser = await db.user.create({
              data: {
                email: user.email,
                role: "MEMBER",
                memberId: newMember.id
              }
            })
          }
          token.sub = dbUser.id
          token.role = dbUser.role
          token.memberId = dbUser.memberId
        } else {
          token.role = user.role
          token.memberId = user.memberId
        }
      }
      return token
    },
    async session({ session, token }) {
      // Make custom claims available on the session object
      if (token && session.user) {
        session.user.id = token.sub as string
        session.user.role = token.role as string
        session.user.memberId = token.memberId as string | null
      }
      return session
    },
  },
  pages: {
    signIn: "/login",
  },
})
