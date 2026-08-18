import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const settings = await prisma.settings.findFirst();
  if (settings) {
    await prisma.settings.update({
      where: { id: settings.id },
      data: { gymName: "myGym" },
    });
    console.log("Updated gymName to myGym in database");
  } else {
    // If settings don't exist, create it
    await prisma.settings.create({
      data: {
        gymName: "myGym"
      }
    });
    console.log("Created Settings with gymName myGym");
  }
}

main()
  .catch(e => console.error(e))
  .finally(async () => await prisma.$disconnect());
