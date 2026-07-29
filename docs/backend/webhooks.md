# Webhooks

This document outlines the GitHub Webhook architecture, which serves as the sole inbound trigger for the autonomous evaluation pipeline.

## Delivery Pipeline

1. **GitHub App Webhook Triggered**: A PR is opened, updated, or reviewed.
2. **`POST /api/webhooks/github`**: The route handler receives the webhook.
3. **Signature Verification**: Validates the payload against `GITHUB_WEBHOOK_SECRET`.
4. **Idempotency Deduplication**: A record is created in the database to prevent duplicate execution of the same event.
5. **Enqueue**: The event data is pushed to a background queue (BullMQ/Redis) for asynchronous processing, and the API returns `202 Accepted`.

## Security Measures

- **Constant-Time Verification**: We use `crypto.timingSafeEqual` in `src/lib/github/webhook-verify.ts` to prevent timing attacks when comparing the signature.
- **Raw Buffer Hashing**: We compute the HMAC on the raw buffer body before any JSON parsing to guarantee no subtle character manipulations invalidate the signature.

## Idempotency

GitHub guarantees at-least-once delivery, meaning we must safely handle duplicate webhooks (such as when GitHub hits a temporary timeout or a user manually clicks "Redeliver").

We handle this using the `WebhookDelivery` model in Prisma. When a webhook is received, we insert its `x-github-delivery` ID. If this insert triggers a `P2002` (Unique Constraint Violation), we know it's a duplicate and silently return `200 OK` so GitHub marks it successful without creating a redundant pipeline job.

## Queue Strategy

Because GitHub requires webhooks to respond within a ~10 second timeout window, we **never** perform complex logic inline in the route handler. If we did, a large repository could cause the handler to timeout, which would make GitHub retry the webhook continuously.

Instead, the route handler does zero business logic. It verifies, deduplicates, and immediately enqueues the `pr-ingest` job.
