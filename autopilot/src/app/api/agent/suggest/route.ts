import { NextRequest, NextResponse } from 'next/server';
import { readStore, updateStore } from '@/lib/store';
import { runAgentSuggestions } from '@/lib/agent/orchestrator';

export async function POST(req: NextRequest) {
  const body = (await req.json()) as {
    goal?: 'mess_backup' | 'budget_combos' | 'ask';
    mealId?: string;
    prompt?: string;
  };

  const state = await readStore();
  const result = await runAgentSuggestions(state, {
    goal: body.goal ?? 'mess_backup',
    mealId: body.mealId,
    prompt: body.prompt,
  });

  await updateStore((prev) => ({
    ...prev,
    agentLogs: [...result.toolLogs.reverse(), ...prev.agentLogs].slice(0, 30),
  }));

  return NextResponse.json({ ok: true, ...result });
}
