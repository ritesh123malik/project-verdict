import { PrismaClient } from "@prisma/client";

import { env } from "../env";

const prismaClientSingleton = () => {
  return new PrismaClient();
};

// In development, Next.js clears Node.js cache on hot-reload, which can cause
// exhausted Postgres connections if a new PrismaClient is instantiated every time.
// This pattern attaches the client to the global object to persist it across hot reloads.
declare global {
  var prismaGlobal: undefined | ReturnType<typeof prismaClientSingleton>;
}

export const prisma = globalThis.prismaGlobal ?? prismaClientSingleton();

if (env.NODE_ENV !== "production") {
  globalThis.prismaGlobal = prisma;
}
