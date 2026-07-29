import * as crypto from "node:crypto";

import { InternalError } from "@/src/lib/errors";

/**
 * Validates a GitHub webhook payload against its HMAC-SHA256 signature.
 * Uses crypto.timingSafeEqual for constant-time comparison to prevent timing attacks.
 *
 * @param payload The raw buffer of the request body (must not be parsed yet)
 * @param signatureHeader The x-hub-signature-256 header value
 * @returns boolean indicating if the signature is valid
 */
export function verifyGithubWebhookSignature(
  payload: Buffer,
  signatureHeader: string | null,
): boolean {
  if (!signatureHeader) {
    return false;
  }

  // GitHub sends signatures as "sha256=..."
  const signatureParts = signatureHeader.split("=");
  if (signatureParts.length !== 2 || signatureParts[0] !== "sha256") {
    return false;
  }

  const signatureValue = signatureParts[1];
  if (!signatureValue) {
    return false;
  }

  const webhookSecret = process.env.GITHUB_WEBHOOK_SECRET;
  if (!webhookSecret) {
    throw new InternalError("GITHUB_WEBHOOK_SECRET is not configured");
  }

  try {
    const hmac = crypto.createHmac("sha256", webhookSecret);
    hmac.update(payload);
    const expectedSignature = hmac.digest("hex");

    const expectedBuffer = Buffer.from(expectedSignature, "utf8");
    const receivedBuffer = Buffer.from(signatureValue, "utf8");

    if (expectedBuffer.length !== receivedBuffer.length) {
      return false;
    }

    return crypto.timingSafeEqual(expectedBuffer, receivedBuffer);
  } catch (error) {
    // If any crypto error occurs (e.g. invalid encoding), fail safely
    return false;
  }
}
