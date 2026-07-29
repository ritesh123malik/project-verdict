import { NextRequest, NextResponse } from "next/server";

import { verifyGithubWebhookSignature } from "@/src/lib/github/webhook-verify";
import { isDuplicateDelivery, updateDeliveryStatus } from "@/src/lib/github/webhook-dedupe";
import { enqueuePrIngest } from "@/src/lib/queue/producer";
import { logger } from "@/src/lib/logger";

/**
 * Handles incoming GitHub webhooks.
 * Validates HMAC signature, checks idempotency via delivery ID,
 * and enqueues background jobs.
 */
export async function POST(req: NextRequest) {
  try {
    const signature = req.headers.get("x-hub-signature-256");
    const deliveryId = req.headers.get("x-github-delivery");
    const event = req.headers.get("x-github-event");

    if (!deliveryId || !event) {
      logger.warn("webhook-handler", "Missing GitHub delivery or event headers");
      return NextResponse.json({ error: "Missing required headers" }, { status: 400 });
    }

    // 1. Read raw buffer for signature verification
    const arrayBuffer = await req.arrayBuffer();
    const rawBody = Buffer.from(arrayBuffer);

    // 2. Verify signature before parsing
    if (!verifyGithubWebhookSignature(rawBody, signature)) {
      logger.error("webhook-handler", "Invalid webhook signature", { deliveryId });
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // 3. Check for duplicates / Idempotency
    const isDuplicate = await isDuplicateDelivery({
      deliveryId,
      event,
      // We parse repoFullName and prNumber shortly if possible,
      // but for the initial dedupe record we can just insert the deliveryId
      // and update it after parsing if we want. For simplicity, we insert now with nulls,
      // which is fine since the deliveryId is the only unique key needed.
      repoFullName: null,
      prNumber: null,
    });

    if (isDuplicate) {
      logger.info("webhook-handler", "Duplicate webhook delivery ignored", { deliveryId });
      return NextResponse.json({ message: "Duplicate delivery ignored" }, { status: 200 });
    }

    // 4. Parse payload
    let payload: unknown;
    try {
      payload = JSON.parse(rawBody.toString("utf8"));
    } catch (e) {
      logger.error("webhook-handler", "Malformed JSON payload", { deliveryId });
      return NextResponse.json({ error: "Malformed JSON" }, { status: 400 });
    }

    // We only care about PRs and pushes to PR branches.
    // For now, if it's a pull_request event, enqueue it.
    if (event === "pull_request" && payload.action) {
      const repoFullName = payload.repository?.full_name;
      const prNumber = payload.pull_request?.number;
      const headSha = payload.pull_request?.head?.sha;
      const installationId = payload.installation?.id;

      if (!repoFullName || !prNumber || !headSha || !installationId) {
        logger.warn("webhook-handler", "Webhook payload missing required fields", { deliveryId });
        return NextResponse.json({ error: "Missing required payload fields" }, { status: 400 });
      }

      logger.info("webhook-handler", "Processing pull_request event", {
        deliveryId,
        repoFullName,
        prNumber,
        action: payload.action,
      });

      try {
        await enqueuePrIngest({
          deliveryId,
          repoFullName,
          prNumber,
          headSha,
          action: payload.action,
          installationId,
        });

        // Optionally update the dedupe record to indicate it's been enqueued
        await updateDeliveryStatus(deliveryId, "enqueued");
      } catch (queueError: unknown) {
        logger.error("webhook-handler", "Failed to enqueue webhook", {
          deliveryId,
          error: queueError.message,
        });
        // Return 503 so GitHub will retry the webhook later
        return NextResponse.json({ error: "Service Unavailable" }, { status: 503 });
      }
    } else {
      logger.info("webhook-handler", "Ignored non-PR event", { event, deliveryId });
    }

    return NextResponse.json({ message: "Accepted" }, { status: 202 });
  } catch (error: unknown) {
    logger.error("webhook-handler", "Unexpected internal error processing webhook", {
      error: error.message,
    });
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
