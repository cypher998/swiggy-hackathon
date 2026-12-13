import { NextRequest, NextResponse } from 'next/server';
import { updateStore } from '@/lib/store';
import { SEED_SQUAD_POLL } from '@/lib/seed';

interface PollActionBody {
  action: 'create' | 'vote' | 'simulate_all' | 'reset';
  title?: string;
  targetDate?: string;
  memberNames?: string[];
  memberId?: string;
  voted?: boolean;
  cuisine?: string;
  maxBudgetPerPerson?: number;
  datePref?: string;
}

export async function POST(req: NextRequest) {
  const body = (await req.json()) as PollActionBody;

  const updated = await updateStore((prev) => {
    if (body.action === 'reset') {
      return {
        ...prev,
        squadPoll: structuredClone(SEED_SQUAD_POLL),
      };
    }

    if (body.action === 'create') {
      const names = (body.memberNames && body.memberNames.length >= 3
        ? body.memberNames
        : ['You', 'Diya', 'Rohan', 'Meera', 'Vikram']
      ).slice(0, 8);
      const code = `SWG-${Math.floor(1000 + Math.random() * 8999)}`;
      const nextPoll = {
        id: `squad_${Date.now()}`,
        title: body.title?.trim() || 'Campus Squad Dinner',
        shareCode: code,
        targetDate: body.targetDate?.trim() || 'This Saturday · 8:00 PM',
        members: names.map((name, idx) => ({
          id: `m_${idx + 1}`,
          name,
          voted: idx === 0,
          cuisine: 'North Indian',
          maxBudgetPerPerson: 350,
          datePref: body.targetDate?.trim() || 'Saturday 8 PM',
        })),
      };

      return {
        ...prev,
        squadPoll: nextPoll,
        agentLogs: [
          {
            id: `log_${Date.now()}_sqc`,
            timestamp: new Date().toISOString(),
            toolName: 'create_squad_poll',
            source: 'agent' as const,
            input: { title: nextPoll.title, members: names.length, shareCode: code },
            outputSummary: `Created squad poll "${nextPoll.title}" (${code}) for ${names.length} members.`,
            durationMs: 4,
            status: 'ok' as const,
          },
          ...prev.agentLogs,
        ].slice(0, 30),
      };
    }

    if (body.action === 'simulate_all') {
      const nextMembers = prev.squadPoll.members.map((m) => ({
        ...m,
        voted: true,
      }));
      return {
        ...prev,
        squadPoll: {
          ...prev.squadPoll,
          members: nextMembers,
        },
        agentLogs: [
          {
            id: `log_${Date.now()}_sqs`,
            timestamp: new Date().toISOString(),
            toolName: 'collect_squad_votes',
            source: 'agent' as const,
            input: { votes: `${nextMembers.length}/${nextMembers.length}` },
            outputSummary: `All ${nextMembers.length} squad members voted. Consensus unlocked for Dineout search.`,
            durationMs: 3,
            status: 'ok' as const,
          },
          ...prev.agentLogs,
        ].slice(0, 30),
      };
    }

    // action === 'vote'
    const nextMembers = prev.squadPoll.members.map((m) => {
      if (m.id !== body.memberId) return m;
      return {
        ...m,
        voted: body.voted !== undefined ? body.voted : !m.voted,
        ...(body.cuisine ? { cuisine: body.cuisine } : {}),
        ...(body.maxBudgetPerPerson ? { maxBudgetPerPerson: body.maxBudgetPerPerson } : {}),
        ...(body.datePref ? { datePref: body.datePref } : {}),
      };
    });

    return {
      ...prev,
      squadPoll: {
        ...prev.squadPoll,
        members: nextMembers,
      },
    };
  });

  return NextResponse.json({ ok: true, squadPoll: updated.squadPoll });
}
