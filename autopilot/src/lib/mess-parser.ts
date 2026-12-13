import { MessMeal } from '@/types/autopilot';
import { SEED_MESS_MENU } from './seed';

const DAYS_ORDER = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
];

function normalizeDay(raw: string): { day: string; dayIndex: number } {
  const lower = raw.toLowerCase();
  for (let i = 0; i < DAYS_ORDER.length; i++) {
    const full = DAYS_ORDER[i].toLowerCase();
    if (lower.includes(full) || lower.includes(full.slice(0, 3))) {
      return { day: DAYS_ORDER[i], dayIndex: i };
    }
  }
  return { day: 'Monday', dayIndex: 0 };
}

function normalizeMealType(raw: string): {
  mealType: MessMeal['mealType'];
  timeLabel: string;
} {
  const lower = raw.toLowerCase();
  if (lower.includes('break')) return { mealType: 'Breakfast', timeLabel: '8:00 AM' };
  if (lower.includes('dinner') || lower.includes('night')) {
    return { mealType: 'Dinner', timeLabel: '8:00 PM' };
  }
  return { mealType: 'Lunch', timeLabel: '12:30 PM' };
}

export function parseMessMenuText(rawText: string): MessMeal[] {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const parsed: MessMeal[] = [];
  for (const line of lines) {
    const colonIdx = line.indexOf(':');
    if (colonIdx === -1) continue;
    const header = line.slice(0, colonIdx).trim();
    const dishStr = line.slice(colonIdx + 1).trim();
    const dishes = dishStr
      .split(/[,|]+/)
      .map((d) => d.trim())
      .filter(Boolean);
    if (dishes.length === 0) continue;

    const { day, dayIndex } = normalizeDay(header);
    const { mealType, timeLabel } = normalizeMealType(header);
    parsed.push({
      id: `${day.slice(0, 3).toLowerCase()}_${mealType.toLowerCase()}_${parsed.length}`,
      day,
      dayIndex,
      mealType,
      timeLabel,
      dishes,
    });
  }

  return parsed.length > 0 ? parsed : SEED_MESS_MENU;
}

export async function parseMessMenuWithVision(
  imageBase64: string,
  mediaType: string
): Promise<{ meals: MessMeal[]; usedClaudeVision: boolean; note: string }> {
  const apiKey = process.env.ANTHROPIC_API_KEY?.trim();

  if (!apiKey) {
    return {
      meals: SEED_MESS_MENU,
      usedClaudeVision: false,
      note: 'Offline fallback parser used (set ANTHROPIC_API_KEY in .env.local for live Claude Vision).',
    };
  }

  try {
    const cleanBase64 = imageBase64.replace(/^data:[^;]+;base64,/, '');
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 1500,
        system:
          'Extract hostel mess menu items into strict JSON array: [{"day":"Monday","mealType":"Lunch","dishes":["Dish 1","Dish 2"]}]. Output JSON only.',
        messages: [
          {
            role: 'user',
            content: [
              {
                type: 'image',
                source: {
                  type: 'base64',
                  media_type: mediaType || 'image/jpeg',
                  data: cleanBase64,
                },
              },
              {
                type: 'text',
                text: 'Parse this weekly mess menu photo into JSON.',
              },
            ],
          },
        ],
      }),
    });

    if (!res.ok) {
      throw new Error(`Claude Vision returned ${res.status}`);
    }

    const data = (await res.json()) as {
      content?: Array<{ type: string; text?: string }>;
    };
    const text = data.content?.find((c) => c.type === 'text')?.text ?? '';
    const jsonMatch = text.match(/\[[\s\S]*\]/);
    if (!jsonMatch) throw new Error('Could not extract JSON array from Vision output');

    const rawItems = JSON.parse(jsonMatch[0]) as Array<{
      day: string;
      mealType: string;
      dishes: string[];
    }>;

    const meals: MessMeal[] = rawItems
      .filter((m) => Array.isArray(m.dishes) && m.dishes.length > 0)
      .map((m, idx) => {
        const { day, dayIndex } = normalizeDay(m.day || 'Monday');
        const { mealType, timeLabel } = normalizeMealType(m.mealType || 'Lunch');
        return {
          id: `${day.slice(0, 3).toLowerCase()}_${mealType.toLowerCase()}_${idx}`,
          day,
          dayIndex,
          mealType,
          timeLabel,
          dishes: m.dishes.map((d) => String(d).trim()).filter(Boolean),
        };
      });

    if (meals.length === 0) throw new Error('Empty Vision meal list');

    return {
      meals,
      usedClaudeVision: true,
      note: `Parsed ${meals.length} meals via Claude Vision.`,
    };
  } catch (err) {
    return {
      meals: SEED_MESS_MENU,
      usedClaudeVision: false,
      note: `Vision fallback (${
        err instanceof Error ? err.message : 'offline'
      }): loaded structured 7-day sample menu.`,
    };
  }
}
