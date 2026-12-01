import { NextResponse } from "next/server";
import { sendBuyerOrderConfirmation, type StoredOrder } from "@/lib/order-notification";

export const runtime = "nodejs";

/**
 * Dev-only diagnostic endpoint to test the real confirmation email without checkout.
 * Usage: GET /api/dev/test-email?to=someone@example.com
 * Disabled automatically in production.
 */
export async function GET(request: Request) {
  if (process.env.NODE_ENV === "production") {
    return NextResponse.json({ error: "Disabled in production." }, { status: 404 });
  }

  const url = new URL(request.url);
  const to = url.searchParams.get("to") ?? process.env.ORDER_NOTIFICATION_EMAIL;

  if (!to) {
    return NextResponse.json({ error: "Provide ?to=email@example.com" }, { status: 400 });
  }

  const now = new Date().toISOString();
  const testId = `test-${crypto.randomUUID()}`;
  const order: StoredOrder = {
    id: testId,
    status: "paid",
    currency: "cad",
    shippingAmount: 0,
    deliveryMethod: "pickup",
    deliveryLabel: "Cueillette au Terminus Beauport",
    createdAt: now,
    updatedAt: now,
    buyerEmail: to,
    stripeSessionId: testId,
    stripePaymentIntentId: `pi_${testId}`,
    items: [
      {
        id: 2,
        name: "Petite boîte MiKawaii",
        unitPrice: 26,
        quantity: 1,
        customization: {
          scoopCount: 1,
          notes: "Test de l’affichage du courriel de confirmation.",
          surpriseStar: false,
          socialMediaVideo: false,
          recipientName: "Client test",
          audience: "child",
        },
      },
    ],
  };

  const result = await sendBuyerOrderConfirmation(order, to);

  return NextResponse.json(
    {
      ok: result.sent,
      to,
      testOrderId: testId,
      result,
    },
    { status: result.sent ? 200 : 502 }
  );
}

