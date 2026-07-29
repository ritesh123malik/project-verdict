import { prisma } from "../src/lib/db/client";

export default async function globalSetup() {
  console.log("=== Playwright Global Setup: Seeding E2E Fixtures ===");

  const e2eUser = await prisma.user.upsert({
    where: { supabaseUserId: "e2e-test-user-id" },
    update: {},
    create: {
      supabaseUserId: "e2e-test-user-id",
      email: "e2e-tester@verdict.ai",
      login: "e2e-tester",
      githubId: "999999",
      name: "E2E Automated Tester",
    },
  });

  const e2eRepo = await prisma.repository.upsert({
    where: { fullName: "verdict-e2e/stable-test-repo" },
    update: {},
    create: {
      userId: e2eUser.id,
      fullName: "verdict-e2e/stable-test-repo",
      owner: "verdict-e2e",
      name: "stable-test-repo",
      githubId: "888888",
    },
  });

  console.log(`✓ Seeded test repository: ${e2eRepo.fullName}`);
}
