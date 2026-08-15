import { PrismaClient, MemberStatus, MembershipStatus, AttendanceSource, StreakRuleType, AddOnType, UserRole } from "@prisma/client";

const prisma = new PrismaClient();

// ─── Helpers ────────────────────────────────────────────────────────────────────

function daysAgo(days: number): Date {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d;
}

function daysFromNow(days: number): Date {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d;
}

function monthsAgo(months: number): Date {
  const d = new Date();
  d.setMonth(d.getMonth() - months);
  return d;
}

function monthsFromNow(months: number): Date {
  const d = new Date();
  d.setMonth(d.getMonth() + months);
  return d;
}

/** Convert rupees to paise (integer) */
function paise(rupees: number): number {
  return Math.round(rupees * 100);
}

// ─── Realistic Indian names ─────────────────────────────────────────────────────

const MEMBER_DATA: { name: string; phone: string }[] = [
  { name: "Aarav Sharma", phone: "9876543210" },
  { name: "Vivaan Patel", phone: "9876543211" },
  { name: "Aditya Gupta", phone: "9876543212" },
  { name: "Vihaan Singh", phone: "9876543213" },
  { name: "Arjun Reddy", phone: "9876543214" },
  { name: "Sai Kumar", phone: "9876543215" },
  { name: "Reyansh Joshi", phone: "9876543216" },
  { name: "Ayaan Verma", phone: "9876543217" },
  { name: "Krishna Iyer", phone: "9876543218" },
  { name: "Ishaan Nair", phone: "9876543219" },
  { name: "Priya Mehta", phone: "9876543220" },
  { name: "Ananya Das", phone: "9876543221" },
  { name: "Sneha Choudhury", phone: "9876543222" },
  { name: "Diya Banerjee", phone: "9876543223" },
  { name: "Kavya Rao", phone: "9876543224" },
  { name: "Meera Pillai", phone: "9876543225" },
  { name: "Riya Desai", phone: "9876543226" },
  { name: "Zara Khan", phone: "9876543227" },
  { name: "Isha Saxena", phone: "9876543228" },
  { name: "Tara Bhat", phone: "9876543229" },
  { name: "Rohan Mishra", phone: "9876543230" },
  { name: "Karan Malhotra", phone: "9876543231" },
  { name: "Rahul Kapoor", phone: "9876543232" },
  { name: "Amit Trivedi", phone: "9876543233" },
  { name: "Deepak Pandey", phone: "9876543234" },
  { name: "Pooja Agarwal", phone: "9876543235" },
  { name: "Neha Srivastava", phone: "9876543236" },
  { name: "Sunita Tiwari", phone: "9876543237" },
  { name: "Manish Dubey", phone: "9876543238" },
  { name: "Vikram Chauhan", phone: "9876543239" },
];

// ─── Main seed function ─────────────────────────────────────────────────────────

async function main() {
  console.log("🌱 Seeding Gym Retention App database...\n");

  // 1. Settings — singleton gym profile
  const settings = await prisma.settings.create({
    data: {
      gymName: "Iron Temple Fitness",
      timezone: "Asia/Kolkata",
      noShowThresholdDays: 10,
      defaultStreakTarget: 4,
      renewalReminderDays: [14, 7, 3, 0, -3],
      assistedCheckInEnabled: true,
    },
  });
  console.log(`✅ Settings: "${settings.gymName}"`);

  // 2. Plans — monthly, quarterly, half-yearly, yearly
  const plans = await Promise.all([
    prisma.plan.create({
      data: {
        name: "Monthly",
        durationMonths: 1,
        basePricePaise: paise(1000),
        discountPaise: 0,
        benefits: ["Gym floor access", "Locker"],
        active: true,
      },
    }),
    prisma.plan.create({
      data: {
        name: "Quarterly",
        durationMonths: 3,
        basePricePaise: paise(2500),
        discountPaise: paise(500),
        benefits: ["Gym floor access", "Locker", "1 fitness assessment"],
        active: true,
      },
    }),
    prisma.plan.create({
      data: {
        name: "Half-Yearly",
        durationMonths: 6,
        basePricePaise: paise(4500),
        discountPaise: paise(1500),
        benefits: ["Gym floor access", "Locker", "2 fitness assessments", "1 diet consultation"],
        active: true,
      },
    }),
    prisma.plan.create({
      data: {
        name: "Yearly",
        durationMonths: 12,
        basePricePaise: paise(8000),
        discountPaise: paise(4000),
        benefits: ["Gym floor access", "Locker", "4 fitness assessments", "2 diet consultations", "Priority scheduling"],
        active: true,
      },
    }),
  ]);
  console.log(`✅ Plans: ${plans.length} created`);

  // 3. Members — 30 with realistic Indian names
  // Distribution:
  //   - Members 0–17 (18): ACTIVE with active memberships
  //   - Members 18–20 (3):  PAUSED with frozen memberships
  //   - Members 21–24 (4):  EXPIRED memberships (member still ACTIVE, membership EXPIRED)
  //   - Members 25–27 (3):  CANCELLED
  //   - Members 28–29 (2):  BLOCKED
  //
  // Red-list candidates: Members 12–17 (6) — last attendance 10–20 days ago
  // Expiring soon: Members 0–4 (5) — membership expiry within 7 days

  const members = await Promise.all(
    MEMBER_DATA.map((m, i) => {
      let status: MemberStatus = MemberStatus.ACTIVE;
      if (i >= 25 && i <= 27) status = MemberStatus.CANCELLED;
      else if (i >= 28) status = MemberStatus.BLOCKED;
      else if (i >= 18 && i <= 20) status = MemberStatus.PAUSED;

      return prisma.member.create({
        data: {
          name: m.name,
          phone: m.phone,
          joinDate: monthsAgo(Math.floor(Math.random() * 12) + 1),
          status,
          marketingConsent: Math.random() > 0.3,
          serviceMessageConsent: true,
          assignedTrainer: i % 5 === 0 ? "Vikram Coach" : i % 7 === 0 ? "Priya Trainer" : null,
        },
      });
    })
  );
  console.log(`✅ Members: ${members.length} created`);

  // 4. Memberships
  const memberships = [];

  for (let i = 0; i < members.length; i++) {
    const member = members[i];
    const plan = plans[i % plans.length];

    let msStatus: MembershipStatus;
    let startDate: Date;
    let expiryDate: Date;
    let freezeStart: Date | null = null;
    let freezeEnd: Date | null = null;

    if (i >= 25 && i <= 27) {
      // Cancelled members
      msStatus = MembershipStatus.CANCELLED;
      startDate = monthsAgo(6);
      expiryDate = monthsAgo(1);
    } else if (i >= 28) {
      // Blocked members
      msStatus = MembershipStatus.EXPIRED;
      startDate = monthsAgo(8);
      expiryDate = monthsAgo(2);
    } else if (i >= 21 && i <= 24) {
      // Expired memberships
      msStatus = MembershipStatus.EXPIRED;
      startDate = monthsAgo(4);
      expiryDate = daysAgo(Math.floor(Math.random() * 30) + 1);
    } else if (i >= 18 && i <= 20) {
      // Frozen/paused memberships
      msStatus = MembershipStatus.FROZEN;
      startDate = monthsAgo(3);
      expiryDate = monthsFromNow(2);
      freezeStart = daysAgo(14);
      freezeEnd = daysFromNow(14);
    } else if (i >= 0 && i <= 4) {
      // Expiring within 7 days (5 members)
      msStatus = MembershipStatus.ACTIVE;
      startDate = monthsAgo(plan.durationMonths);
      expiryDate = daysFromNow(Math.floor(Math.random() * 7) + 1);
    } else {
      // Normal active memberships
      msStatus = MembershipStatus.ACTIVE;
      startDate = monthsAgo(Math.floor(Math.random() * 3) + 1);
      expiryDate = monthsFromNow(Math.floor(Math.random() * 6) + 1);
    }

    const ms = await prisma.membership.create({
      data: {
        memberId: member.id,
        planId: plan.id,
        startDate,
        expiryDate,
        status: msStatus,
        freezeStart,
        freezeEnd,
        renewalSource: msStatus === MembershipStatus.ACTIVE ? "SELF" : null,
      },
    });
    memberships.push(ms);
  }
  console.log(`✅ Memberships: ${memberships.length} created`);

  // 5. Attendance records
  // Regular members (0–11): recent attendance (1–5 days ago)
  // Red-list candidates (12–17): last attendance 10–20 days ago
  // Others: sparse or no attendance

  for (let i = 0; i < 18; i++) {
    const member = members[i];
    const isRedList = i >= 12 && i <= 17;

    if (isRedList) {
      // Last attendance 10–20 days ago
      const lastDaysAgo = 10 + Math.floor(Math.random() * 11);
      await prisma.attendance.create({
        data: {
          memberId: member.id,
          checkInAt: daysAgo(lastDaysAgo),
          source: AttendanceSource.QR,
        },
      });
      // Also add some earlier attendance for history
      for (let j = 1; j <= 3; j++) {
        await prisma.attendance.create({
          data: {
            memberId: member.id,
            checkInAt: daysAgo(lastDaysAgo + j * 2),
            source: Math.random() > 0.5 ? AttendanceSource.QR : AttendanceSource.ASSISTED,
          },
        });
      }
    } else {
      // Recent and regular attendance
      const numCheckins = 3 + Math.floor(Math.random() * 5);
      for (let j = 0; j < numCheckins; j++) {
        await prisma.attendance.create({
          data: {
            memberId: member.id,
            checkInAt: daysAgo(j),
            source: Math.random() > 0.3 ? AttendanceSource.QR : AttendanceSource.ASSISTED,
          },
        });
      }
    }
  }

  const attendanceCount = await prisma.attendance.count();
  console.log(`✅ Attendance records: ${attendanceCount} created`);

  // 6. Streaks for active members (0–17)
  for (let i = 0; i < 18; i++) {
    const member = members[i];
    const isRedList = i >= 12;

    await prisma.streak.create({
      data: {
        memberId: member.id,
        ruleType: StreakRuleType.WEEKLY_GOAL,
        target: 4,
        currentValue: isRedList ? 0 : Math.floor(Math.random() * 5) + 1,
        bestValue: Math.floor(Math.random() * 10) + 3,
        lastUpdatedAt: isRedList ? daysAgo(12) : daysAgo(1),
      },
    });
  }

  const streakCount = await prisma.streak.count();
  console.log(`✅ Streaks: ${streakCount} created`);

  // 7. Payments — for active memberships
  for (let i = 0; i < 18; i++) {
    const member = members[i];
    const ms = memberships[i];
    const plan = plans[i % plans.length];

    await prisma.payment.create({
      data: {
        memberId: member.id,
        orderId: `order_seed_${i.toString().padStart(3, "0")}`,
        providerReference: `pay_seed_${i.toString().padStart(3, "0")}`,
        amountPaise: plan.basePricePaise - plan.discountPaise,
        status: "PAID",
        verifiedAt: ms.startDate,
      },
    });
  }

  const paymentCount = await prisma.payment.count();
  console.log(`✅ Payments: ${paymentCount} created`);

  // 8. AddOns
  const addOns = await Promise.all([
    prisma.addOn.create({
      data: {
        type: AddOnType.PT,
        title: "Personal Training — 12 Sessions",
        pricePaise: paise(6000),
        validityDays: 45,
        capacity: 20,
        active: true,
      },
    }),
    prisma.addOn.create({
      data: {
        type: AddOnType.PT,
        title: "Personal Training — 24 Sessions",
        pricePaise: paise(10000),
        validityDays: 90,
        capacity: 15,
        active: true,
      },
    }),
    prisma.addOn.create({
      data: {
        type: AddOnType.DIET,
        title: "Custom Diet Plan — 1 Month",
        pricePaise: paise(1500),
        validityDays: 30,
        capacity: null,
        active: true,
      },
    }),
    prisma.addOn.create({
      data: {
        type: AddOnType.DIET,
        title: "Custom Diet Plan — 3 Months",
        pricePaise: paise(3500),
        validityDays: 90,
        capacity: null,
        active: true,
      },
    }),
    prisma.addOn.create({
      data: {
        type: AddOnType.SUPPLEMENT,
        title: "Whey Protein (1kg)",
        pricePaise: paise(2200),
        validityDays: null,
        capacity: 50,
        active: true,
      },
    }),
    prisma.addOn.create({
      data: {
        type: AddOnType.SUPPLEMENT,
        title: "BCAA (30 servings)",
        pricePaise: paise(900),
        validityDays: null,
        capacity: 30,
        active: true,
      },
    }),
  ]);
  console.log(`✅ AddOns: ${addOns.length} created`);

  // 9. Users — 1 Owner, 1 Staff (no trainer users in MVP)
  const ownerUser = await prisma.user.create({
    data: {
      phone: "9800000001",
      email: "owner@irontemple.com",
      role: UserRole.OWNER,
      memberId: null,
    },
  });

  const staffUser = await prisma.user.create({
    data: {
      phone: "9800000002",
      email: "frontdesk@irontemple.com",
      role: UserRole.STAFF,
      memberId: null,
    },
  });

  // Create User records for first 5 members (to test Member↔User link)
  for (let i = 0; i < 5; i++) {
    await prisma.user.create({
      data: {
        phone: members[i].phone,
        role: UserRole.MEMBER,
        memberId: members[i].id,
      },
    });
  }

  const userCount = await prisma.user.count();
  console.log(`✅ Users: ${userCount} created (1 owner, 1 staff, 5 member-linked)`);

  // 10. AuditLog entries for key seed operations
  await prisma.auditLog.create({
    data: {
      actor: "system",
      action: "SEED_COMPLETED",
      recordType: "Settings",
      recordId: settings.id,
      afterData: { gymName: settings.gymName, seededAt: new Date().toISOString() },
    },
  });

  for (const ms of memberships.slice(0, 5)) {
    await prisma.auditLog.create({
      data: {
        actor: "system",
        action: "MEMBERSHIP_CREATED",
        recordType: "Membership",
        recordId: ms.id,
        afterData: { status: ms.status, startDate: ms.startDate.toISOString(), expiryDate: ms.expiryDate.toISOString() },
      },
    });
  }

  const auditCount = await prisma.auditLog.count();
  console.log(`✅ AuditLog entries: ${auditCount} created`);

  // ─── Summary ──────────────────────────────────────────────────────────────────

  console.log("\n📊 Seed Summary:");
  console.log(`   Settings:      ${await prisma.settings.count()}`);
  console.log(`   Plans:         ${await prisma.plan.count()}`);
  console.log(`   Members:       ${await prisma.member.count()}`);
  console.log(`   Memberships:   ${await prisma.membership.count()}`);
  console.log(`   Attendance:    ${await prisma.attendance.count()}`);
  console.log(`   Streaks:       ${await prisma.streak.count()}`);
  console.log(`   Payments:      ${await prisma.payment.count()}`);
  console.log(`   AddOns:        ${await prisma.addOn.count()}`);
  console.log(`   Users:         ${await prisma.user.count()}`);
  console.log(`   AuditLogs:     ${await prisma.auditLog.count()}`);

  // Verification queries
  const redListCandidates = await prisma.member.count({
    where: {
      status: MemberStatus.ACTIVE,
      attendances: {
        every: {
          checkInAt: { lt: daysAgo(10) },
        },
      },
      memberships: {
        some: {
          status: MembershipStatus.ACTIVE,
        },
      },
    },
  });

  const expiringMemberships = await prisma.membership.count({
    where: {
      status: MembershipStatus.ACTIVE,
      expiryDate: {
        lte: daysFromNow(7),
        gte: new Date(),
      },
    },
  });

  console.log(`\n🔍 Verification:`);
  console.log(`   Red-list candidates (active members, no attendance in 10+ days): ${redListCandidates}`);
  console.log(`   Memberships expiring within 7 days: ${expiringMemberships}`);
  console.log(`   Owner users: ${await prisma.user.count({ where: { role: UserRole.OWNER } })}`);
  console.log(`   Staff users: ${await prisma.user.count({ where: { role: UserRole.STAFF } })}`);

  // Verify money is stored as paise
  const samplePlan = await prisma.plan.findFirst({ where: { name: "Monthly" } });
  console.log(`   Monthly plan price (paise): ${samplePlan?.basePricePaise} (₹${(samplePlan?.basePricePaise ?? 0) / 100})`);

  console.log("\n🌱 Seed complete!\n");
}

main()
  .catch((e) => {
    console.error("❌ Seed failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
