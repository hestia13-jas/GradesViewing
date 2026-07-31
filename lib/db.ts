import { PrismaClient } from "@prisma/client";

// Prevents exhausting DB connections during Next.js dev hot-reload,
// and keeps a single client per serverless invocation on Vercel.
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
