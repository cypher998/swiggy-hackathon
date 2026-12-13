import { NextRequest, NextResponse } from 'next/server';
import { readStore, updateStore } from '@/lib/store';
import { getSwiggyClient } from '@/lib/swiggy';

interface BookSquadBody {
  restaurantId: string;
  restaurantName: string;
  area: string;
  slotTime: string;
  discountText: string;
  avgCostForTwo: number;
}

export async function POST(req: NextRequest) {
  const start = Date.now();
  const body = (await req.json()) as BookSquadBody;

  const state = await readStore();
  const partySize = Math.max(1, state.squadPoll.members.length);
  const client = getSwiggyClient();

  const bookingRes = await client.bookDineoutSlot({
    restaurantId: body.restaurantId,
    restaurantName: body.restaurantName,
    slotTime: body.slotTime,
    date: state.squadPoll.targetDate,
    partySize,
  });

  // Extract discount percentage (e.g. "20% OFF") for realistic estimated split
  const pctMatch = body.discountText.match(/(\d+)%/);
  const discountPct = pctMatch ? Number(pctMatch[1]) : 15;
  const rawBill = Math.round((body.avgCostForTwo / 2) * partySize);
  const estimatedTotalBill = Math.round(rawBill * (1 - discountPct / 100));
  const perPersonSplit = Math.round(estimatedTotalBill / partySize);

  const booking = {
    bookingId: bookingRes.bookingId,
    confirmationCode: bookingRes.confirmationCode,
    restaurantId: body.restaurantId,
    restaurantName: body.restaurantName,
    area: body.area,
    slotTime: body.slotTime,
    date: state.squadPoll.targetDate,
    partySize,
    estimatedTotalBill,
    perPersonSplit,
    discountText: body.discountText,
    source: bookingRes.source,
  };

  const updated = await updateStore((prev) => ({
    ...prev,
    squadPoll: {
      ...prev.squadPoll,
      selectedRestaurantId: body.restaurantId,
      booking,
    },
    agentLogs: [
      {
        id: `log_${Date.now()}_split`,
        timestamp: new Date().toISOString(),
        toolName: 'calculate_split',
        source: 'agent' as const,
        input: { totalBill: estimatedTotalBill, partySize, discountPct },
        outputSummary: `Estimated total ₹${estimatedTotalBill} (${discountPct}% Dineout off) -> ₹${perPersonSplit}/person across ${partySize} members.`,
        durationMs: 3,
        status: 'ok' as const,
      },
      {
        id: `log_${Date.now()}_book`,
        timestamp: new Date().toISOString(),
        toolName: 'book_table',
        source: bookingRes.source,
        input: {
          restaurant: body.restaurantName,
          slot: body.slotTime,
          partySize,
        },
        outputSummary: `Confirmed table ${bookingRes.confirmationCode} at ${body.restaurantName} (${body.slotTime}) for ${partySize}.`,
        durationMs: Math.max(12, Date.now() - start),
        status: 'ok' as const,
      },
      ...prev.agentLogs,
    ].slice(0, 30),
  }));

  return NextResponse.json({ ok: true, squadPoll: updated.squadPoll });
}
