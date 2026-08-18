import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("🧹 Clearing dummy data...");

  await prisma.auditLog.deleteMany();
  console.log("Deleted AuditLogs");
  
  await prisma.otpCode.deleteMany();
  console.log("Deleted OtpCodes");

  await prisma.notification.deleteMany();
  console.log("Deleted Notifications");
  
  await prisma.addOnOrder.deleteMany();
  console.log("Deleted AddOnOrders");

  await prisma.renewalOrder.deleteMany();
  console.log("Deleted RenewalOrders");
  
  await prisma.payment.deleteMany();
  console.log("Deleted Payments");
  
  await prisma.followUp.deleteMany();
  console.log("Deleted FollowUps");

  await prisma.noShowCase.deleteMany();
  console.log("Deleted NoShowCases");
  
  await prisma.streak.deleteMany();
  console.log("Deleted Streaks");
  
  await prisma.attendance.deleteMany();
  console.log("Deleted Attendances");
  
  await prisma.membership.deleteMany();
  console.log("Deleted Memberships");
  
  // Delete users except the owner (8123649448)
  const deletedUsers = await prisma.user.deleteMany({
    where: {
      phone: {
        not: "8123649448",
      },
    },
  });
  console.log(`Deleted ${deletedUsers.count} Users (kept owner 8123649448)`);

  await prisma.member.deleteMany();
  console.log("Deleted Members");

  console.log("✅ Dummy data cleared successfully!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
