import { PrismaClient } from "@prisma/client"
const prisma = new PrismaClient()

async function main() {
  const phone = "8123649448"
  const existingUser = await prisma.user.findUnique({ where: { phone } })
  if (existingUser) {
    await prisma.user.update({
      where: { phone },
      data: { role: "OWNER" }
    })
    console.log(`Updated existing user ${phone} to OWNER`)
  } else {
    await prisma.user.create({
      data: { phone, role: "OWNER" }
    })
    console.log(`Created new OWNER user with phone ${phone}`)
  }
}

main()
  .then(async () => {
    await prisma.$disconnect()
  })
  .catch(async (e) => {
    console.error(e)
    await prisma.$disconnect()
    process.exit(1)
  })
