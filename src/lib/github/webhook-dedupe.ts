import { prisma } from "@/src/lib/db/client";

export interface WebhookDeliveryData {
  deliveryId: string;
  event: string;
  repoFullName: string | null;
  prNumber: number | null;
}

/**
 * Attempts to record a webhook delivery in the database.
 * If the deliveryId already exists, this function catches the unique constraint
 * violation and returns `true` to indicate the webhook is a duplicate.
 * Otherwise, it records the delivery and returns `false`.
 *
 * @returns boolean true if duplicate, false if new
 */
export async function isDuplicateDelivery(data: WebhookDeliveryData): Promise<boolean> {
  try {
    await prisma.webhookDelivery.create({
      data: {
        deliveryId: data.deliveryId,
        event: data.event,
        repoFullName: data.repoFullName,
        prNumber: data.prNumber,
        status: "accepted",
      },
    });
    return false;
  } catch (error: unknown) {
    // P2002 is Prisma's code for "Unique constraint failed"
    if (error?.code === "P2002") {
      return true;
    }
    // If it's a different database error, we throw so the route can return 503
    throw error;
  }
}

/**
 * Updates the status of an existing delivery (e.g. to "enqueued")
 */
export async function updateDeliveryStatus(deliveryId: string, status: string): Promise<void> {
  await prisma.webhookDelivery.update({
    where: { deliveryId },
    data: { status },
  });
}
