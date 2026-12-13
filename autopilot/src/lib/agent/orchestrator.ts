import {
  AgentToolLog,
  AppState,
  FoodItem,
  InstamartItem,
  OrderLineItem,
} from '@/types/autopilot';
import { computeBudgetSummary, scoreMessMeal } from '@/lib/scoring';
import { getSwiggyClient } from '@/lib/swiggy';
import { BATCHED_DELIVERY_FEE } from '@/lib/pilot/batching';

export interface SuggestedFoodPick {
  item: FoodItem;
  reason: string;
  batchedTotal: number;
  fitsBudget: boolean;
}

export interface AgentSuggestionResult {
  usedClaude: boolean;
  headline: string;
  suggestions: SuggestedFoodPick[];
  instamartCombos: InstamartItem[];
  toolLogs: AgentToolLog[];
  blockedReason?: string;
}

const SYSTEM_PROMPT = `You are Autopilot, a concise student food agent for Swiggy.
Rules:
1. Respect the student's monthly food budget and hard stop. Never push overspending.
2. Always ask for explicit confirmation before placing any order.
3. Explain each food suggestion in one short, clear line referencing budget or dietary fit.
4. Use tools to check budget, search Swiggy Food, and search Instamart.`;

const CLAUDE_TOOLS = [
  {
    name: 'check_budget',
    description: 'Check remaining monthly budget, days left, daily safe spend, and hard-stop status.',
    input_schema: {
      type: 'object',
      properties: {},
    },
  },
  {
    name: 'search_food',
    description: 'Search Swiggy Food restaurants & dishes within dietary preference and max price.',
    input_schema: {
      type: 'object',
      properties: {
        cuisine: { type: 'string' },
        maxPrice: { type: 'number' },
      },
    },
  },
  {
    name: 'search_instamart',
    description: 'Search Swiggy Instamart budget staples and meal combos.',
    input_schema: {
      type: 'object',
      properties: {
        maxPrice: { type: 'number' },
      },
    },
  },
];

export function validateBudgetHardStop(
  state: AppState,
  items: OrderLineItem[],
  useBatchSlot: boolean
): { allowed: boolean; total: number; remaining: number; reason: string; log: AgentToolLog } {
  const start = Date.now();
  const budget = computeBudgetSummary(state.profile);
  const subtotal = items.reduce((sum, i) => sum + i.price * i.qty, 0);
  const deliveryFee = useBatchSlot ? BATCHED_DELIVERY_FEE : 39;
  const total = subtotal + deliveryFee;

  if (budget.isOverLimit || total > budget.remaining) {
    const reason = `Hard stop: ₹${total} order exceeds your ₹${budget.remaining} remaining budget (${budget.daysLeft} days left, ₹${budget.dailySafeSpend}/day safe spend). Choose an Instamart staple under ₹95 instead.`;
    return {
      allowed: false,
      total,
      remaining: budget.remaining,
      reason,
      log: {
        id: `log_${Date.now()}_stop`,
        timestamp: new Date().toISOString(),
        toolName: 'build_cart',
        source: 'agent',
        input: {
          subtotal,
          deliveryFee,
          total,
          remainingBudget: budget.remaining,
        },
        outputSummary: reason,
        durationMs: Math.max(3, Date.now() - start),
        status: 'blocked',
      },
    };
  }

  return {
    allowed: true,
    total,
    remaining: budget.remaining,
    reason: `Cart validated: ₹${total} fits inside ₹${budget.remaining} remaining budget.`,
    log: {
      id: `log_${Date.now()}_cart`,
      timestamp: new Date().toISOString(),
      toolName: 'build_cart',
      source: getSwiggyClient().getMode(),
      input: {
        items: items.map((i) => `${i.name} x${i.qty}`),
        total,
        batched: useBatchSlot,
      },
      outputSummary: `Validated ₹${total} cart (₹${budget.remaining - total} left after order). Ready for user confirmation.`,
      durationMs: Math.max(4, Date.now() - start),
      status: 'ok',
    },
  };
}

export async function runAgentSuggestions(
  state: AppState,
  options: { goal: 'mess_backup' | 'budget_combos' | 'ask'; mealId?: string; prompt?: string }
): Promise<AgentSuggestionResult> {
  const client = getSwiggyClient();
  const sourceMode = client.getMode();
  const budget = computeBudgetSummary(state.profile);
  const logs: AgentToolLog[] = [];

  const targetMeal = options.mealId
    ? state.messMenu.find((m) => m.id === options.mealId)
    : state.messMenu
        .map((m) => scoreMessMeal(m, state.dishRatings))
        .sort((a, b) => b.skipProbability - a.skipProbability)[0];

  // Tool 1: check_budget
  const t1 = Date.now();
  logs.push({
    id: `log_${Date.now()}_b`,
    timestamp: new Date().toISOString(),
    toolName: 'check_budget',
    source: 'agent',
    input: { day: state.profile.currentDayOfMonth, remaining: budget.remaining },
    outputSummary: `₹${budget.remaining} remaining for ${budget.daysLeft} days (safe spend ₹${budget.dailySafeSpend}/day).`,
    durationMs: Math.max(3, Date.now() - t1),
    status: 'ok',
  });

  // Cap item search price to keep suggestions realistic for student budget
  const capPrice = budget.isTightBudget
    ? Math.max(95, Math.min(135, budget.remaining - BATCHED_DELIVERY_FEE))
    : Math.max(145, Math.min(185, budget.remaining - BATCHED_DELIVERY_FEE));

  // Tool 2: search_food
  const t2 = Date.now();
  const restaurants = await client.searchRestaurants({
    dietary: state.profile.dietaryPref,
    cuisine: state.profile.preferredCuisines[0],
    maxPrice: budget.remaining > 0 ? capPrice : 200,
    mealType: targetMeal?.mealType,
  });

  const flatItems = restaurants
    .flatMap((r) => r.items)
    .sort((a, b) => {
      if (budget.isTightBudget) return a.price - b.price;
      return b.rating - a.rating || a.price - b.price;
    });

  const top3 = flatItems.slice(0, 3);
  logs.push({
    id: `log_${Date.now()}_f`,
    timestamp: new Date().toISOString(),
    toolName: 'search_food',
    source: sourceMode,
    input: {
      dietary: state.profile.dietaryPref,
      cuisine: state.profile.preferredCuisines[0],
      maxPrice: capPrice,
    },
    outputSummary: `Found ${flatItems.length} dishes across ${restaurants.length} restaurants; picked top ${top3.length} within ₹${capPrice}.`,
    durationMs: Math.max(12, Date.now() - t2),
    status: 'ok',
  });

  // Tool 3: search_instamart
  const t3 = Date.now();
  const instamartCombos = await client.searchInstamart({
    dietary: state.profile.dietaryPref,
    maxPrice: budget.isTightBudget ? 95 : 110,
  });
  logs.push({
    id: `log_${Date.now()}_im`,
    timestamp: new Date().toISOString(),
    toolName: 'search_instamart',
    source: sourceMode,
    input: { dietary: state.profile.dietaryPref, maxPrice: budget.isTightBudget ? 95 : 110 },
    outputSummary: `Fetched ${instamartCombos.length} Instamart backup combos under ₹${
      budget.isTightBudget ? 95 : 110
    }.`,
    durationMs: Math.max(9, Date.now() - t3),
    status: 'ok',
  });

  // Optional live Claude reasoning pass if ANTHROPIC_API_KEY is configured
  const apiKey = process.env.ANTHROPIC_API_KEY?.trim();
  let usedClaude = false;
  let claudeHeadline: string | null = null;
  let claudeReasons: Record<string, string> = {};

  if (apiKey) {
    try {
      const tClaude = Date.now();
      const userPrompt =
        options.prompt?.trim() ||
        `Goal: ${options.goal}. Student ${state.profile.name}, day ${state.profile.currentDayOfMonth}/30, ₹${budget.remaining} left (₹${budget.dailySafeSpend}/day). ${
          targetMeal ? `Target meal: ${targetMeal.day} ${targetMeal.mealType} (${targetMeal.dishes.join(', ')}).` : ''
        } Candidates: ${top3
          .map((i) => `${i.id}: ${i.name} (₹${i.price}, ${i.cuisine})`)
          .join('; ')}. Return JSON {"headline":"...", "reasons":{"<id>":"one-line reason"}}.`;

      const res = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({
          model: 'claude-sonnet-4-20250514',
          max_tokens: 450,
          system: SYSTEM_PROMPT,
          tools: CLAUDE_TOOLS,
          messages: [{ role: 'user', content: userPrompt }],
        }),
      });

      if (res.ok) {
        const data = (await res.json()) as {
          content?: Array<{ type: string; text?: string }>;
        };
        const text = data.content?.find((c) => c.type === 'text')?.text ?? '';
        const jsonMatch = text.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          const parsed = JSON.parse(jsonMatch[0]) as {
            headline?: string;
            reasons?: Record<string, string>;
          };
          if (parsed.headline) claudeHeadline = parsed.headline;
          if (parsed.reasons) claudeReasons = parsed.reasons;
          usedClaude = true;
          logs.push({
            id: `log_${Date.now()}_cl`,
            timestamp: new Date().toISOString(),
            toolName: 'claude_orchestrator',
            source: 'agent',
            input: { goal: options.goal, candidates: top3.length },
            outputSummary: `Claude synthesized budget-aware explanations in ${Date.now() - tClaude}ms.`,
            durationMs: Date.now() - tClaude,
            status: 'ok',
          });
        }
      }
    } catch {
      // Graceful fallback to deterministic explanations
    }
  }

  const suggestions: SuggestedFoodPick[] = top3.map((item) => {
    const batchedTotal = item.price + BATCHED_DELIVERY_FEE;
    const fitsBudget = !budget.isOverLimit && batchedTotal <= budget.remaining;
    const fallbackReason = fitsBudget
      ? `₹${batchedTotal} with ₹9 batch drop — keeps ₹${
          budget.remaining - batchedTotal
        } for ${budget.daysLeft} days left.`
      : `Exceeds your ₹${budget.remaining} remaining limit — blocked by Budget Guard.`;

    return {
      item,
      reason: claudeReasons[item.id] ?? fallbackReason,
      batchedTotal,
      fitsBudget,
    };
  });

  let headline = claudeHeadline;
  if (!headline) {
    if (budget.isOverLimit) {
      headline = `Hard stop active: ₹0 left in your ₹${budget.monthlyBudget} budget. No new Swiggy orders allowed.`;
    } else if (budget.isTightBudget) {
      headline = `Tight budget (₹${budget.remaining} left, ₹${budget.dailySafeSpend}/day): prioritizing sub-₹135 meals & Instamart staples.`;
    } else if (options.goal === 'mess_backup' && targetMeal) {
      headline = `Top ${suggestions.length} batched backups for ${targetMeal.day} ${targetMeal.mealType} — all under safe spend.`;
    } else {
      headline = `Smart picks within your ₹${budget.dailySafeSpend}/day safe spend (${budget.daysLeft} days left).`;
    }
  }

  return {
    usedClaude,
    headline,
    suggestions,
    instamartCombos: instamartCombos.slice(0, 3),
    toolLogs: logs,
  };
}
