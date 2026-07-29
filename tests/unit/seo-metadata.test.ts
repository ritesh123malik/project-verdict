import { siteMetadata, noIndexMetadata } from "../../src/lib/seo";

function assert(condition: boolean, msg: string) {
  if (!condition) throw new Error(`Assertion failed: ${msg}`);
}

async function runSeoAuditTest() {
  console.log("=== Running Volume 4 SEO, Open Graph & Robots Verification ===");

  // 1. Open Graph Metadata
  console.log("\n[TEST 1] Open Graph Metadata Verification");
  const og = siteMetadata.openGraph as any;
  assert(og.title.includes("Verdict"), "OG title contains Verdict");
  assert(og.siteName === "Verdict", "OG siteName is Verdict");
  assert(og.images.length > 0, "OG image configured");
  assert(og.images[0].url === "/og-image.png", "OG image URL is /og-image.png");
  console.log("✓ Open Graph social card preview metadata verified!");

  // 2. Authenticated Noindex Metadata
  console.log("\n[TEST 2] Authenticated Route Noindex Protection");
  const robots = noIndexMetadata.robots as any;
  assert(robots.index === false, "robots.index is false");
  assert(robots.follow === false, "robots.follow is false");
  assert(robots.googleBot.index === false, "googleBot.index is false");
  console.log("✓ Authenticated route noindex protection verified!");

  console.log("\n✓ ALL SEO & OPEN GRAPH VERIFICATIONS PASSED CLEANLY!");
}

runSeoAuditTest().catch((err) => {
  console.error("SEO audit failed:", err);
  process.exit(1);
});
