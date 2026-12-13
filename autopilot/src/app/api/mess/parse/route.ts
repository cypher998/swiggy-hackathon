import { NextRequest, NextResponse } from 'next/server';
import { parseMessMenuText, parseMessMenuWithVision } from '@/lib/mess-parser';
import { updateStore } from '@/lib/store';
import { MessMeal } from '@/types/autopilot';

interface ParseBody {
  rawText?: string;
  imageBase64?: string;
  mediaType?: string;
}

export async function POST(req: NextRequest) {
  const start = Date.now();
  const body = (await req.json()) as ParseBody;

  let meals: MessMeal[];
  let note: string;
  let usedVision = false;

  if (body.imageBase64) {
    const result = await parseMessMenuWithVision(
      body.imageBase64,
      body.mediaType ?? 'image/jpeg'
    );
    meals = result.meals;
    note = result.note;
    usedVision = result.usedClaudeVision;
  } else if (body.rawText && body.rawText.trim()) {
    meals = parseMessMenuText(body.rawText);
    note = `Parsed ${meals.length} mess meals from uploaded text.`;
  } else {
    return NextResponse.json(
      { error: 'Provide either menu text or an image.' },
      { status: 400 }
    );
  }

  await updateStore((prev) => ({
    ...prev,
    messMenu: meals,
    agentLogs: [
      {
        id: `log_${Date.now()}_parse`,
        timestamp: new Date().toISOString(),
        toolName: 'parse_mess_menu',
        source: 'agent' as const,
        input: {
          mode: body.imageBase64 ? (usedVision ? 'claude_vision' : 'vision_fallback') : 'text',
          mealsExtracted: meals.length,
        },
        outputSummary: note,
        durationMs: Math.max(8, Date.now() - start),
        status: 'ok' as const,
      },
      ...prev.agentLogs,
    ].slice(0, 30),
  }));

  return NextResponse.json({ ok: true, meals, note, usedVision });
}
