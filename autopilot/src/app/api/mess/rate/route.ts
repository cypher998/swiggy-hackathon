import { NextRequest, NextResponse } from 'next/server';
import { updateStore } from '@/lib/store';
import { scoreMessMeal } from '@/lib/scoring';
import { MessDishRating } from '@/types/autopilot';

export async function POST(req: NextRequest) {
  const body = (await req.json()) as { dish?: string; rating?: MessDishRating };
  if (!body.dish || !body.rating) {
    return NextResponse.json({ error: 'dish and rating required' }, { status: 400 });
  }

  const updated = await updateStore((prev) => ({
    ...prev,
    dishRatings: {
      ...prev.dishRatings,
      [body.dish!]: body.rating!,
    },
    agentLogs: [
      {
        id: `log_${Date.now()}_rate`,
        timestamp: new Date().toISOString(),
        toolName: 'rate_mess_dish',
        source: 'agent' as const,
        input: { dish: body.dish, rating: body.rating },
        outputSummary: `Marked "${body.dish}" as "${body.rating}" and re-scored weekly mess skip risk.`,
        durationMs: 3,
        status: 'ok' as const,
      },
      ...prev.agentLogs,
    ].slice(0, 30),
  }));

  const scoredMeals = updated.messMenu.map((m) =>
    scoreMessMeal(m, updated.dishRatings)
  );

  return NextResponse.json({ ok: true, dishRatings: updated.dishRatings, scoredMeals });
}
