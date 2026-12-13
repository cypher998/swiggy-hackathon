import {
  MessDishRating,
  MessMeal,
  ScoredMeal,
  UserProfile,
} from '@/types/autopilot';

/**
 * Explainable skip-probability rule (no black box):
 * - Baseline skip tendency: 20%
 * - Each dish rated 'skip': +32%
 * - Each dish rated 'like': -15%
 * - Clamped between 5% and 95%
 */
export function scoreMessMeal(
  meal: MessMeal,
  ratings: Record<string, MessDishRating>
): ScoredMeal {
  const skippedDishes: string[] = [];
  const likedDishes: string[] = [];

  for (const dish of meal.dishes) {
    const r = ratings[dish] ?? 'neutral';
    if (r === 'skip') skippedDishes.push(dish);
    if (r === 'like') likedDishes.push(dish);
  }

  const rawScore = 20 + skippedDishes.length * 32 - likedDishes.length * 15;
  const skipProbability = Math.max(5, Math.min(95, rawScore));

  const skipLabel: ScoredMeal['skipLabel'] =
    skipProbability >= 65 ? 'High' : skipProbability >= 40 ? 'Medium' : 'Low';

  let explanation = 'Balanced menu based on your past ratings.';
  if (skippedDishes.length > 0) {
    explanation = `${skippedDishes.length} of ${meal.dishes.length} dishes rated "skip" (${skippedDishes.join(
      ', '
    )}) -> ${skipProbability}% skip risk`;
  } else if (likedDishes.length > 0) {
    explanation = `${likedDishes.length} favourite dish${
      likedDishes.length > 1 ? 'es' : ''
    } (${likedDishes.join(', ')}) -> likely eating in mess`;
  }

  const recommendedSlotId =
    meal.mealType === 'Dinner' ? 'slot_dinner_2030' : 'slot_lunch_1315';

  return {
    ...meal,
    skipProbability,
    skipLabel,
    explanation,
    recommendedSlotId,
  };
}

export interface BudgetSummary {
  monthlyBudget: number;
  spentThisMonth: number;
  remaining: number;
  daysElapsed: number;
  daysLeft: number;
  dailySafeSpend: number;
  avgSpendPerDaySoFar: number;
  projectedMonthEndSpend: number;
  utilizationPct: number;
  isTightBudget: boolean;
  isOverLimit: boolean;
  warningText: string | null;
}

export function computeBudgetSummary(profile: UserProfile): BudgetSummary {
  const remaining = Math.max(0, profile.monthlyBudget - profile.spentThisMonth);
  const daysElapsed = Math.max(1, profile.currentDayOfMonth);
  const daysLeft = Math.max(1, profile.totalDaysInMonth - profile.currentDayOfMonth);
  const dailySafeSpend = Math.floor(remaining / daysLeft);
  const avgSpendPerDaySoFar = Math.round(profile.spentThisMonth / daysElapsed);
  const projectedMonthEndSpend = Math.round(
    avgSpendPerDaySoFar * profile.totalDaysInMonth
  );
  const utilizationPct = Math.min(
    100,
    Math.round((profile.spentThisMonth / Math.max(1, profile.monthlyBudget)) * 100)
  );
  const isOverLimit = profile.spentThisMonth >= profile.monthlyBudget;
  const isTightBudget = dailySafeSpend < 85 || remaining < 600;

  let warningText: string | null = null;
  if (isOverLimit) {
    warningText =
      'Monthly budget reached. Autopilot hard-stop is active and will block non-essential orders.';
  } else if (isTightBudget) {
    warningText = `Tight month-end pace: ₹${dailySafeSpend}/day safe spend for ${daysLeft} days left. Stick to Instamart staples or ₹99–₹139 combos.`;
  } else if (projectedMonthEndSpend > profile.monthlyBudget) {
    warningText = `At ₹${avgSpendPerDaySoFar}/day, you may overshoot ₹${profile.monthlyBudget} by ~₹${
      projectedMonthEndSpend - profile.monthlyBudget
    }. Batched drops help keep delivery at ₹9.`;
  }

  return {
    monthlyBudget: profile.monthlyBudget,
    spentThisMonth: profile.spentThisMonth,
    remaining,
    daysElapsed,
    daysLeft,
    dailySafeSpend,
    avgSpendPerDaySoFar,
    projectedMonthEndSpend,
    utilizationPct,
    isTightBudget,
    isOverLimit,
    warningText,
  };
}
