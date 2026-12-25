import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { env } from "./env.js";

const adapter = new PrismaPg({
  connectionString: env.databaseUrl,
  max: Number(process.env.DB_POOL_MAX || 2),
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 5_000
});

export const prisma = new PrismaClient({
  adapter,
  log: env.nodeEnv === "development" ? ["warn", "error"] : ["error"]
});
