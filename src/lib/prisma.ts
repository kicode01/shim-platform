import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function resolveDatabaseUrl(): string | undefined {
  const raw = process.env.DATABASE_URL;
  if (!raw) return undefined;
  let url = raw;
  const append = (param: string) => {
    url = `${url}${url.includes("?") ? "&" : "?"}${param}`;
  };
  if (!url.includes("connect_timeout=")) append("connect_timeout=30");
  if (!url.includes("pool_timeout=")) append("pool_timeout=40");
  if (!url.includes("connection_limit=")) {
    append(process.env.VERCEL === "1" ? "connection_limit=1" : "connection_limit=3");
  }
  return url;
}

function createPrismaClient(): PrismaClient {
  const url = resolveDatabaseUrl();
  return url
    ? new PrismaClient({ datasources: { db: { url } } })
    : new PrismaClient();
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

globalForPrisma.prisma = prisma;
