import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("DATABASE_URL is required");
const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

async function main() {
  const email = process.env.CENTRAL_MANAGER_EMAIL?.trim().toLowerCase();
  const password = process.env.CENTRAL_MANAGER_PASSWORD;
  if (!email || !password) {
    console.log("Set CENTRAL_MANAGER_EMAIL and CENTRAL_MANAGER_PASSWORD to seed manager.");
    return;
  }
  if (password.length < 12) throw new Error("CENTRAL_MANAGER_PASSWORD must contain at least 12 characters");
  const passwordHash = await bcrypt.hash(password, 12);
  await prisma.user.upsert({
    where: { email },
    update: {},
    create: { name: "Central Manager", email, passwordHash, role: "CENTRAL_MANAGER" }
  });
  console.log("Central Manager seed completed.");
}

main()
  .catch((error) => { console.error(error); process.exitCode = 1; })
  .finally(async () => { await prisma.$disconnect(); });
