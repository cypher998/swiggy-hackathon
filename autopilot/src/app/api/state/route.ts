import { NextResponse } from 'next/server';
import { readStore } from '@/lib/store';
import { DEMO_PERSONAS } from '@/lib/seed';
import { getLastMcpFallbackReason, getSwiggyClient, isMockMode } from '@/lib/swiggy';
import { getActiveMcpToken } from '@/lib/swiggy/oauth';
import { getPilotBatchSlots } from '@/lib/pilot/batching';
import { computeBudgetSummary, scoreMessMeal } from '@/lib/scoring';

export async function GET() {
  const state = await readStore();
  const client = getSwiggyClient();
  const restaurants = await client.searchRestaurants({
    dietary: state.profile.dietaryPref,
    cuisine: state.profile.preferredCuisines[0],
  });
  const instamartCombos = await client.searchInstamart({
    dietary: state.profile.dietaryPref,
  });

  const scoredMeals = state.messMenu.map((meal) =>
    scoreMessMeal(meal, state.dishRatings)
  );
  const budgetSummary = computeBudgetSummary(state.profile);
  const batchSlots = getPilotBatchSlots(state.profile.campusDropPoint);
  const hasMcpToken = Boolean(await getActiveMcpToken());

  return NextResponse.json({
    state,
    mode: isMockMode() ? 'mock' : 'mcp',
    hasMcpToken,
    mcpFallbackReason: getLastMcpFallbackReason(),
    personas: DEMO_PERSONAS,
    scoredMeals,
    budgetSummary,
    batchSlots,
    restaurants,
    instamartCombos,
  });
}
