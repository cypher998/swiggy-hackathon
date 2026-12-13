'use client';

import {
  AlertTriangle,
  ArrowRight,
  Clock,
  Info,
  ShieldCheck,
  Sparkles,
  Star,
  Truck,
  Users,
  Wallet,
} from 'lucide-react';
import {
  BatchSlot,
  RestaurantOption,
  ScoredMeal,
  SquadPoll,
  TrackedOrder,
  UserProfile,
} from '@/types/autopilot';
import { BudgetSummary } from '@/lib/scoring';
import { VegMark } from './VegMark';
import { FoodImage } from './FoodImage';
import { LiveTrackerCard } from './LiveTrackerCard';
import { PendingCartDraft } from './OrderConfirmSheet';

export type AppTab = 'home' | 'mess' | 'budget' | 'squad' | 'impact';

interface HomeViewProps {
  profile: UserProfile;
  budgetSummary: BudgetSummary;
  scoredMeals: ScoredMeal[];
  batchSlots: BatchSlot[];
  restaurants: RestaurantOption[];
  squadPoll: SquadPoll;
  orders: TrackedOrder[];
  updatingOrder: boolean;
  onNavigateTab: (tab: AppTab) => void;
  onOpenOnboarding: () => void;
  onSelectOrderDraft: (draft: PendingCartDraft) => void;
  onAdvanceOrderStage: (orderId: string) => void;
}

const SEGMENT_LABELS: Record<UserProfile['segment'], string> = {
  hostel_mess: 'Hostel · Mess Paid',
  hostel_no_mess: 'Hostel · No Mess',
  day_scholar: 'Day Scholar',
};

export function HomeView({
  profile,
  budgetSummary,
  scoredMeals,
  batchSlots,
  restaurants,
  squadPoll,
  orders,
  updatingOrder,
  onNavigateTab,
  onOpenOnboarding,
  onSelectOrderDraft,
  onAdvanceOrderStage,
}: HomeViewProps) {
  const highSkipMeals = scoredMeals.filter((m) => m.skipLabel === 'High');
  const topSkipMeal = highSkipMeals[0] ?? scoredMeals[0];
  const recommendedItems = restaurants
    .flatMap((r) => r.items)
    .filter((item) => item.price <= Math.max(175, budgetSummary.dailySafeSpend + 70))
    .slice(0, 4);

  const votedCount = squadPoll.members.filter((m) => m.voted).length;
  const activeOrder = orders[0];

  return (
    <div className="space-y-4 pb-6">
      {activeOrder && (
        <LiveTrackerCard
          order={activeOrder}
          updating={updatingOrder}
          onAdvanceStage={onAdvanceOrderStage}
        />
      )}
      {/* Segment & Persona Summary Banner */}
      <div className="flex items-center justify-between rounded-2xl bg-white px-3.5 py-2.5 shadow-[0_1px_4px_rgba(0,0,0,0.05)]">
        <div>
          <p className="text-[11px] font-semibold text-[#686B78]">
            Hi {profile.name} · Day {profile.currentDayOfMonth} of {profile.totalDaysInMonth}
          </p>
          <p className="text-xs font-extrabold text-[#1C1E24]">
            {SEGMENT_LABELS[profile.segment]}
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenOnboarding}
          className="rounded-full border border-orange-200 bg-orange-50 px-3 py-1 text-[11px] font-bold text-[#FC8019] hover:bg-orange-100"
        >
          Switch Mode
        </button>
      </div>

      {/* Budget Guard Summary Strip */}
      <div
        onClick={() => onNavigateTab('budget')}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => e.key === 'Enter' && onNavigateTab('budget')}
        className={`cursor-pointer rounded-3xl border p-4 shadow-sm transition hover:shadow-md ${
          budgetSummary.isTightBudget || budgetSummary.isOverLimit
            ? 'border-red-200 bg-gradient-to-br from-red-50 to-orange-50'
            : 'border-orange-100 bg-white'
        }`}
      >
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-orange-100 text-[#FC8019]">
              <Wallet className="h-4 w-4" />
            </span>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wide text-[#686B78]">
                Budget Guard
              </p>
              <p className="text-base font-extrabold text-[#1C1E24]">
                ₹{budgetSummary.remaining.toLocaleString('en-IN')} left{' '}
                <span className="text-xs font-semibold text-[#686B78]">
                  of ₹{budgetSummary.monthlyBudget.toLocaleString('en-IN')}
                </span>
              </p>
            </div>
          </div>
          <span
            className={`rounded-full px-2.5 py-1 text-[11px] font-extrabold ${
              budgetSummary.isTightBudget
                ? 'bg-red-100 text-red-700'
                : 'bg-emerald-50 text-[#1BA672]'
            }`}
          >
            ₹{budgetSummary.dailySafeSpend}/day safe
          </span>
        </div>

        <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-gray-100">
          <div
            className={`h-full rounded-full transition-all ${
              budgetSummary.utilizationPct >= 85 ? 'bg-red-500' : 'bg-[#FC8019]'
            }`}
            style={{ width: `${budgetSummary.utilizationPct}%` }}
          />
        </div>

        <div className="mt-2 flex items-center justify-between text-[11px] text-[#686B78]">
          <span>{budgetSummary.utilizationPct}% used</span>
          <span>{budgetSummary.daysLeft} days left · Hard-stop active</span>
        </div>

        {budgetSummary.warningText && (
          <p className="mt-2 rounded-xl bg-white/80 px-2.5 py-1.5 text-[11px] font-semibold text-red-700">
            {budgetSummary.warningText}
          </p>
        )}
      </div>

      {/* SEGMENT ADAPTIVE HERO CARD */}
      {profile.segment === 'hostel_mess' && topSkipMeal && (
        <div className="rounded-3xl bg-gradient-to-br from-[#1C1E24] to-[#2B2F3A] p-4 text-white shadow-md">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1 rounded-full bg-[#FC8019] px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-white">
              <AlertTriangle className="h-3 w-3" /> Bad Mess Day Alert
            </span>
            <span className="text-[11px] font-bold text-orange-300">
              {topSkipMeal.skipProbability}% skip likelihood
            </span>
          </div>

          <h3 className="mt-2.5 text-base font-extrabold">
            {topSkipMeal.day} {topSkipMeal.mealType}: {topSkipMeal.dishes.slice(0, 2).join(' & ')}
          </h3>
          <p className="mt-1 text-xs text-gray-300">{topSkipMeal.explanation}</p>

          <div className="mt-3 flex items-center justify-between rounded-2xl bg-white/10 px-3 py-2 text-xs">
            <div className="flex items-center gap-2">
              <Truck className="h-4 w-4 text-[#FC8019]" />
              <span>
                Pre-book <strong>8:30 PM Batch</strong> · ₹9 delivery (save ₹30)
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigateTab('mess')}
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-2xl bg-[#FC8019] py-2.5 text-xs font-extrabold text-white transition hover:bg-[#E26D0C]"
          >
            View Mess Backup & ₹9 Batched Picks <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      )}

      {profile.segment === 'hostel_no_mess' && (
        <div className="rounded-3xl border border-orange-200 bg-gradient-to-br from-orange-50 to-amber-50 p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1 rounded-full bg-[#FC8019] px-2.5 py-0.5 text-[10px] font-extrabold uppercase text-white">
              <Sparkles className="h-3 w-3" /> Hostel No-Mess Mode
            </span>
            <span className="text-[11px] font-bold text-[#FC8019]">₹9 Batch Delivery</span>
          </div>
          <h3 className="mt-2 text-base font-extrabold text-[#1C1E24]">
            Plan lunch & dinner around campus drop slots
          </h3>
          <p className="mt-1 text-xs text-[#686B78]">
            Skip solo ₹39 fees. Join 1:15 PM or 8:30 PM drops at {profile.campusDropPoint}.
          </p>
          <button
            type="button"
            onClick={() => onNavigateTab('mess')}
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-2xl bg-[#1C1E24] py-2.5 text-xs font-extrabold text-white"
          >
            Schedule Batched Meal <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      )}

      {profile.segment === 'day_scholar' && (
        <div className="rounded-3xl border border-emerald-200 bg-gradient-to-br from-emerald-50 to-teal-50 p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1 rounded-full bg-[#1BA672] px-2.5 py-0.5 text-[10px] font-extrabold uppercase text-white">
              <ShieldCheck className="h-3 w-3" /> Day Scholar Mode
            </span>
            <span className="text-[11px] font-bold text-[#1BA672]">Mess Module Hidden</span>
          </div>
          <h3 className="mt-2 text-base font-extrabold text-[#1C1E24]">
            Campus lunches + Squad Dineout under ₹{budgetSummary.dailySafeSpend}/day
          </h3>
          <p className="mt-1 text-xs text-[#686B78]">
            Since you don’t pay hostel mess fees, Autopilot focuses on Budget Guard &
            group Dineout splits.
          </p>
        </div>
      )}

      {/* Campus Batch Drop Slots (Pilot Logic — clearly labeled) */}
      {profile.segment !== 'day_scholar' && (
        <div className="rounded-3xl border border-gray-200 bg-white p-3.5 shadow-sm">
          <div className="mb-2.5 flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <Clock className="h-4 w-4 text-[#FC8019]" />
              <h3 className="text-xs font-extrabold uppercase tracking-wide text-[#1C1E24]">
                Campus Batch Slots
              </h3>
            </div>
            <span
              title="Pilot logic (simulated): Swiggy MCP has no native campus batching; consolidated hostel drop saves ₹30 vs ₹39 solo delivery."
              className="inline-flex cursor-help items-center gap-1 rounded-full bg-purple-50 px-2 py-0.5 text-[10px] font-bold text-purple-800"
            >
              <Info className="h-3 w-3" /> Pilot logic (simulated)
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {batchSlots.map((slot) => (
              <div
                key={slot.id}
                className="rounded-2xl border border-gray-100 bg-[#FAFAFB] p-2.5"
              >
                <p className="text-xs font-extrabold text-[#1C1E24]">{slot.label}</p>
                <p className="mt-0.5 text-[11px] text-[#686B78]">
                  Order by {slot.cutoffTime}
                </p>
                <div className="mt-2 flex items-center justify-between text-[11px]">
                  <span className="font-bold text-[#1BA672]">
                    ₹{slot.batchedDeliveryFee} fee
                  </span>
                  <span className="text-[#686B78]">
                    {slot.joinedStudents}/{slot.maxStudents} joined
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Swiggy-styled Within-Budget Picks */}
      <div>
        <div className="mb-2.5 flex items-center justify-between px-1">
          <h3 className="text-sm font-extrabold text-[#1C1E24]">
            Within Your Safe Spend
          </h3>
          <button
            type="button"
            onClick={() => onNavigateTab(profile.segment === 'day_scholar' ? 'budget' : 'mess')}
            className="text-xs font-bold text-[#FC8019]"
          >
            See all
          </button>
        </div>

        <div className="no-scrollbar flex gap-3 overflow-x-auto pb-1">
          {recommendedItems.map((item) => (
            <div
              key={item.id}
              onClick={() =>
                onSelectOrderDraft({
                  restaurantId: item.restaurantId,
                  restaurantName: item.restaurantName,
                  items: [
                    {
                      id: item.id,
                      name: item.name,
                      price: item.price,
                      qty: 1,
                      sourceType: 'food',
                    },
                  ],
                })
              }
              role="button"
              tabIndex={0}
              onKeyDown={(e) =>
                e.key === 'Enter' &&
                onSelectOrderDraft({
                  restaurantId: item.restaurantId,
                  restaurantName: item.restaurantName,
                  items: [
                    {
                      id: item.id,
                      name: item.name,
                      price: item.price,
                      qty: 1,
                      sourceType: 'food',
                    },
                  ],
                })
              }
              className="w-[185px] shrink-0 cursor-pointer overflow-hidden rounded-3xl border border-gray-200 bg-white shadow-sm transition hover:border-[#FC8019]"
            >
              <div className="relative h-28 w-full bg-gray-100">
                <FoodImage
                  src={item.imageUrl}
                  alt={item.name}
                  className="h-full w-full"
                />
                <span className="absolute bottom-2 left-2 rounded-lg bg-black/75 px-2 py-0.5 text-[10px] font-extrabold text-white backdrop-blur-sm">
                  ₹{item.price} · {item.deliveryMinutes}m
                </span>
              </div>
              <div className="p-2.5">
                <div className="flex items-center justify-between">
                  <VegMark veg={item.veg} hasEgg={item.hasEgg} />
                  <span className="inline-flex items-center gap-0.5 rounded-md bg-emerald-50 px-1.5 py-0.5 text-[10px] font-extrabold text-[#1BA672]">
                    <Star className="h-2.5 w-2.5 fill-current" /> {item.rating}
                  </span>
                </div>
                <p className="mt-1.5 line-clamp-1 text-xs font-extrabold text-[#1C1E24]">
                  {item.name}
                </p>
                <p className="line-clamp-1 text-[11px] text-[#686B78]">
                  {item.restaurantName}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Squad Dineout Shortcut */}
      <div
        onClick={() => onNavigateTab('squad')}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => e.key === 'Enter' && onNavigateTab('squad')}
        className="flex cursor-pointer items-center justify-between rounded-3xl border border-gray-200 bg-white p-4 shadow-sm transition hover:border-[#FC8019]"
      >
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-orange-50 text-[#FC8019]">
            <Users className="h-5 w-5" />
          </span>
          <div>
            <p className="text-xs font-extrabold text-[#1C1E24]">{squadPoll.title}</p>
            <p className="text-[11px] text-[#686B78]">
              {votedCount}/{squadPoll.members.length} squad voted · Dineout split ready
            </p>
          </div>
        </div>
        <ArrowRight className="h-4 w-4 text-[#FC8019]" />
      </div>
    </div>
  );
}
