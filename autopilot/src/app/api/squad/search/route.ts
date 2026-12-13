import { NextResponse } from 'next/server';
import { readStore, updateStore } from '@/lib/store';
import { getSwiggyClient } from '@/lib/swiggy';

export async function POST() {
  const start = Date.now();
  const state = await readStore();
  const voters = state.squadPoll.members.filter((m) => m.voted);

  if (voters.length < 3) {
    return NextResponse.json(
      {
        error: `Need at least 3 votes to search Dineout (currently ${voters.length}/${state.squadPoll.members.length}).`,
      },
      { status: 400 }
    );
  }

  // Tally winning cuisine & average max budget per person
  const cuisineCounts = new Map<string, number>();
  for (const v of voters) {
    cuisineCounts.set(v.cuisine, (cuisineCounts.get(v.cuisine) ?? 0) + 1);
  }
  const topCuisine = [...cuisineCounts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'North Indian';
  const avgBudgetPerPerson = Math.round(
    voters.reduce((sum, v) => sum + v.maxBudgetPerPerson, 0) / voters.length
  );

  const client = getSwiggyClient();
  const options = await client.searchDineout({
    cuisine: topCuisine,
    maxBudgetPerPerson: avgBudgetPerPerson,
    partySize: state.squadPoll.members.length,
    date: state.squadPoll.targetDate,
  });

  await updateStore((prev) => ({
    ...prev,
    agentLogs: [
      {
        id: `log_${Date.now()}_do_search`,
        timestamp: new Date().toISOString(),
        toolName: 'search_dineout',
        source: client.getMode(),
        input: {
          cuisine: topCuisine,
          maxBudgetPerPerson: avgBudgetPerPerson,
          partySize: prev.squadPoll.members.length,
        },
        outputSummary: `Consensus (${voters.length} votes): ${topCuisine}, ≤₹${avgBudgetPerPerson}/person. Found ${options.length} Dineout options.`,
        durationMs: Math.max(10, Date.now() - start),
        status: 'ok' as const,
      },
      ...prev.agentLogs,
    ].slice(0, 30),
  }));

  return NextResponse.json({
    ok: true,
    consensus: {
      votedCount: voters.length,
      totalMembers: state.squadPoll.members.length,
      topCuisine,
      avgBudgetPerPerson,
    },
    options,
  });
}
