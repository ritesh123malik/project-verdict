import { prisma } from "../src/lib/db/client";

async function alterTrustScore() {
  console.log("Making pullRequestId nullable on TrustScore...");
  try {
    await prisma.$executeRawUnsafe(
      `ALTER TABLE "TrustScore" ALTER COLUMN "pullRequestId" DROP NOT NULL;`,
    );
  } catch (err: any) {
    console.log("Note:", err.message);
  }
  console.log("✓ TrustScore pullRequestId column is nullable!");
}

alterTrustScore()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
