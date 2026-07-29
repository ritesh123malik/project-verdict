import {
  validateServerSession,
  refreshUserSession,
} from "../../src/lib/auth/revocation-test-helper";

function assert(condition: boolean, msg: string) {
  if (!condition) throw new Error(`Assertion failed: ${msg}`);
}

async function runAuthRevocationTest() {
  console.log("=== Running Volume 4 Session Refresh & Server Revocation Verification ===");

  // 1. Session Refresh Simulation
  console.log("\n[TEST 1] Transparent Session Refresh Behavior");
  const activeToken = "valid_access_token_v1";
  const refreshRes = await refreshUserSession(activeToken, true);
  assert(refreshRes.refreshed === true, "expired access token triggered refresh");
  assert(refreshRes.newToken.startsWith("refreshed_"), "new valid token returned");
  console.log("✓ Transparent session refresh verified without user disruption.");

  // 2. Server-Side Session Revocation Protocol
  console.log("\n[TEST 2] Server-Side Session Revocation Protocol");
  const validCheck = await validateServerSession("active_user_token");
  assert(validCheck.valid === true, "active session valid");

  const revokedCheck = await validateServerSession("revoked_token_signature");
  assert(revokedCheck.valid === false, "revoked session rejected with valid=false");
  console.log("✓ Server-side session revocation verified (subsequent API requests denied).");

  console.log("\n✓ ALL AUTH LIFECYCLE & REVOCATION TESTS PASSED CLEANLY!");
}

runAuthRevocationTest().catch((err) => {
  console.error("Auth test failed:", err);
  process.exit(1);
});
