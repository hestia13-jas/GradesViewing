import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const email = (process.env.SEED_ADMIN_EMAIL || "admin@cvsu.edu.ph").toLowerCase();
  const name = process.env.SEED_ADMIN_NAME || "System Administrator";
  const password = process.env.SEED_ADMIN_PASSWORD || "ChangeMe123!";

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    console.log(`Admin account already exists: ${email}`);
    return;
  }

  const passwordHash = await bcrypt.hash(password, 10);
  await prisma.user.create({
    data: {
      role: "ADMIN",
      email,
      fullName: name,
      passwordHash,
      mustChangePassword: true,
    },
  });

  console.log(`Created admin account: ${email} / temporary password: ${password}`);
  console.log("Log in and change this password immediately.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
