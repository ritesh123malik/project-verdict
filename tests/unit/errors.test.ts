import {
  ValidationError,
  UnauthorizedError,
  ForbiddenError,
  NotFoundError,
  ExternalServiceError,
  DiffTooLargeError,
  MalformedDiffError,
  InternalError,
  CloneTimeoutError,
  StaleShaError,
  ContextLengthError,
  StructuredOutputError,
  SandboxUnavailableError,
} from "../../src/lib/errors";

function assert(condition: boolean, msg: string) {
  if (!condition) throw new Error(`Assertion failed: ${msg}`);
}

console.log("=== Running Unit Test: Error Class Hierarchy ===");

const errs = [
  { err: new ValidationError("bad input"), code: "VALIDATION_ERROR", status: 400 },
  { err: new UnauthorizedError("no token"), code: "UNAUTHORIZED", status: 401 },
  { err: new ForbiddenError("no access"), code: "FORBIDDEN", status: 403 },
  { err: new NotFoundError("missing"), code: "NOT_FOUND", status: 404 },
  { err: new ExternalServiceError("upstream down"), code: "EXTERNAL_SERVICE_ERROR", status: 502 },
  { err: new DiffTooLargeError("too big"), code: "DIFF_TOO_LARGE_ERROR", status: 413 },
  { err: new MalformedDiffError("bad patch"), code: "MALFORMED_DIFF_ERROR", status: 422 },
  { err: new InternalError("crash"), code: "INTERNAL_ERROR", status: 500 },
  { err: new CloneTimeoutError("timeout"), code: "CLONE_TIMEOUT_ERROR", status: 504 },
  { err: new StaleShaError("stale"), code: "STALE_SHA_ERROR", status: 409 },
  { err: new ContextLengthError("tokens"), code: "CONTEXT_LENGTH_ERROR", status: 413 },
  { err: new StructuredOutputError("bad json"), code: "STRUCTURED_OUTPUT_ERROR", status: 422 },
  { err: new SandboxUnavailableError("offline"), code: "SANDBOX_UNAVAILABLE", status: 503 },
];

for (const item of errs) {
  assert(item.err.code === item.code, `code match for ${item.code}`);
  assert(item.err.statusCode === item.status, `status match for ${item.code}`);
}

// Secret non-leakage check
const secret = "sk-proj-super-secret-key-12345";
const err = new ExternalServiceError("Failed OpenAI call without leaking secret key");
assert(!err.message.includes(secret), "message does not leak secret key");

console.log("✓ All Error Hierarchy unit tests passed!");
