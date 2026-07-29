import { captureMonitoringError } from "../../src/lib/monitoring";
import { ExternalServiceError } from "../../src/lib/errors";

function assert(condition: boolean, msg: string) {
  if (!condition) throw new Error(`Assertion failed: ${msg}`);
}

console.log("=== Running Monitoring & Error Dispatch Verification Test ===");

const secretKey = "sk-proj-test-secret-key-99999";
const sampleError = new ExternalServiceError("Upstream API rate limit reached");

const payload = captureMonitoringError("test-api-context", sampleError, {
  userToken: secretKey,
  safeField: "verdict-claim-101",
});

assert(payload.errorName === "ExternalServiceError", "captured error name");
assert(payload.errorCode === "EXTERNAL_SERVICE_ERROR", "captured error code");
assert(payload.statusCode === 502, "captured status code");
assert(payload.context === "test-api-context", "captured context");

console.log("✓ Monitoring error dispatch & payload verification passed!");
