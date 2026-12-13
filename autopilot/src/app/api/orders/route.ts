import { NextRequest, NextResponse } from 'next/server';
import { readStore, updateStore } from '@/lib/store';
import { getSwiggyClient } from '@/lib/swiggy';
import { getPilotBatchSlots } from '@/lib/pilot/batching';
import { validateBudgetHardStop } from '@/lib/agent/orchestrator';
import { OrderLineItem, OrderTrackingState } from '@/types/autopilot';

interface CreateOrderBody {
  restaurantId: string;
  restaurantName: string;
  items: OrderLineItem[];
  batchSlotId?: string | null;
  paymentMode?: 'COD' | 'TEST_MODE';
}

const STAGE_ORDER: OrderTrackingState[] = [
  'scheduled',
  'confirmed',
  'preparing',
  'batched_out_for_delivery',
  'delivered',
];

export async function POST(req: NextRequest) {
  const start = Date.now();
  const body = (await req.json()) as CreateOrderBody;

  if (!body.items || body.items.length === 0) {
    return NextResponse.json({ error: 'Cart is empty' }, { status: 400 });
  }

  const state = await readStore();
  const batchSlots = getPilotBatchSlots(state.profile.campusDropPoint);
  const selectedSlot = body.batchSlotId
    ? batchSlots.find((s) => s.id === body.batchSlotId)
    : undefined;

  // Enforce Budget Guard Hard Stop
  const guard = validateBudgetHardStop(state, body.items, Boolean(selectedSlot));
  if (!guard.allowed) {
    await updateStore((prev) => ({
      ...prev,
      agentLogs: [guard.log, ...prev.agentLogs].slice(0, 30),
    }));
    return NextResponse.json(
      { ok: false, blocked: true, reason: guard.reason },
      { status: 400 }
    );
  }

  const client = getSwiggyClient();
  const order = await client.placeOrder({
    restaurantId: body.restaurantId,
    restaurantName: body.restaurantName,
    items: body.items,
    batchSlot: selectedSlot,
    dropPoint: state.profile.campusDropPoint,
    paymentMode: body.paymentMode ?? 'COD',
  });

  const logsToAdd = [
    ...(selectedSlot
      ? [
          {
            id: `log_${Date.now()}_batch`,
            timestamp: new Date().toISOString(),
            toolName: 'schedule_batch',
            source: 'pilot' as const,
            input: {
              orderId: order.id,
              slot: selectedSlot.label,
              dropPoint: selectedSlot.dropPoint,
              deliveryFee: selectedSlot.batchedDeliveryFee,
            },
            outputSummary: `Pilot logic (simulated): Added ${order.id} to ${selectedSlot.label} at ${selectedSlot.dropPoint} — saved ₹${selectedSlot.savings} on delivery.`,
            durationMs: Math.max(5, Date.now() - start),
            status: 'ok' as const,
          },
        ]
      : []),
    {
      id: `log_${Date.now()}_place`,
      timestamp: new Date().toISOString(),
      toolName: 'place_order',
      source: client.getMode(),
      input: {
        restaurant: order.restaurantName,
        total: order.total,
        paymentMode: order.paymentMode,
      },
      outputSummary: `Confirmed ${order.id} (${order.paymentMode}) for ₹${order.total}.`,
      durationMs: Math.max(8, Date.now() - start),
      status: 'ok' as const,
    },
    guard.log,
  ];

  const updated = await updateStore((prev) => ({
    ...prev,
    profile: {
      ...prev.profile,
      spentThisMonth: prev.profile.spentThisMonth + order.total,
    },
    orders: [order, ...prev.orders],
    agentLogs: [...logsToAdd, ...prev.agentLogs].slice(0, 30),
  }));

  return NextResponse.json({ ok: true, order, profile: updated.profile });
}

export async function PATCH(req: NextRequest) {
  const body = (await req.json()) as { orderId?: string; advance?: boolean };
  if (!body.orderId) {
    return NextResponse.json({ error: 'orderId required' }, { status: 400 });
  }

  const client = getSwiggyClient();
  const state = await readStore();
  const target = state.orders.find((o) => o.id === body.orderId);
  if (!target) {
    return NextResponse.json({ error: 'Order not found' }, { status: 404 });
  }

  let nextStatus: OrderTrackingState;
  if (body.advance) {
    const idx = STAGE_ORDER.indexOf(target.status);
    nextStatus = STAGE_ORDER[Math.min(STAGE_ORDER.length - 1, idx + 1)];
  } else {
    nextStatus = await client.getOrderStatus(target.id, target.createdAt);
  }

  const updated = await updateStore((prev) => ({
    ...prev,
    orders: prev.orders.map((o) =>
      o.id === target.id
        ? { ...o, status: nextStatus, updatedAt: new Date().toISOString() }
        : o
    ),
    agentLogs: [
      {
        id: `log_${Date.now()}_trk`,
        timestamp: new Date().toISOString(),
        toolName: 'track_order',
        source: client.getMode(),
        input: { orderId: target.id, status: nextStatus },
        outputSummary: `Live status for ${target.id}: ${nextStatus.replaceAll('_', ' ')}.`,
        durationMs: 5,
        status: 'ok' as const,
      },
      ...prev.agentLogs,
    ].slice(0, 30),
  }));

  return NextResponse.json({
    ok: true,
    order: updated.orders.find((o) => o.id === target.id),
  });
}
