import { NextRequest, NextResponse } from 'next/server';
import { buildSeedState } from '@/lib/seed';
import { writeStore } from '@/lib/store';

export async function POST(req: NextRequest) {
  const body = (await req.json()) as { personaId?: string };
  const seeded = buildSeedState(body.personaId ?? 'aarav_day18');
  await writeStore(seeded);
  return NextResponse.json({ ok: true, state: seeded });
}
