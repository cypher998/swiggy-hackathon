'use client';

import { useState } from 'react';
import {
  AlertOctagon,
  Package,
  Send,
  ShieldAlert,
  Sparkles,
  Wallet,
} from 'lucide-react';
import { InstamartItem, TrackedOrder, UserProfile } from '@/types/autopilot';
import { BudgetSummary } from '@/lib/scoring';
import { SuggestedFoodPick } from '@/lib/agent/orchestrator';
import { FoodImage } from './FoodImage';
import { VegMark } from './VegMark';
import { LiveTrackerCard } from './LiveTrackerCard';
import { PendingCartDraft } from './OrderConfirmSheet';

interface BudgetViewProps {
  profile: UserProfile;
  budgetSummary: BudgetSummary;
  suggestions: SuggestedFoodPick[];
  instamartCombos: InstamartItem[];
  agentHeadline: string | null;
  orders: TrackedOrder[];
  loadingSuggest: boolean;
  updatingOrder: boolean;
  onAskBudgetAgent: (prompt?: string) => Promise<void>;
  onSelectOrderDraft: (draft: PendingCartDraft) => void;
  onAdvanceOrderStage: (orderId: string) => void;
}

export function BudgetView({
  profile,
  budgetSummary,
  suggestions,
  instamartCombos,
  agentHeadline,
  orders,
  loadingSuggest,
  updatingOrder,
  onAskBudgetAgent,
  onSelectOrderDraft,
  onAdvanceOrderStage,
}: BudgetViewProps) {
  const [promptInput, setPromptInput] = useState('');

  const handleAsk = async (e: React.FormEvent) => {
    e.preventDefault();
    await onAskBudgetAgent(promptInput);
    setPromptInput('');
  };

  return (
    <div className="space-y-4 pb-6">
      {/* Main Budget Meter */}
      <div className="rounded-3xl border border-gray-200 bg-white p-4 shadow-sm">
        <div className="flex items-start justify-between">
          <div>
            <span className="inline-flex items-center gap-1 rounded-full bg-orange-50 px-2.5 py-0.5 text-[10px] font-extrabold uppercase text-[#FC8019]">
              <Wallet className="h-3 w-3" /> Budget Guard · Day {profile.currentDayOfMonth}/
              {profile.totalDaysInMonth}
            </span>
            <h2 className="mt-2 text-2xl font-extrabold text-[#1C1E24]">
              ₹{budgetSummary.remaining.toLocaleString('en-IN')}{' '}
              <span className="text-xs font-semibold text-[#686B78]">
                left of ₹{budgetSummary.monthlyBudget.toLocaleString('en-IN')}
              </span>
            </h2>
          </div>

          <div className="rounded-2xl bg-gray-50 px-3 py-2 text-right">
            <p className="text-[10px] font-bold uppercase text-[#686B78]">Safe / Day</p>
            <p
              className={`text-base font-extrabold ${
                budgetSummary.isTightBudget ? 'text-red-600' : 'text-[#1BA672]'
              }`}
            >
              ₹{budgetSummary.dailySafeSpend}
            </p>
          </div>
        </div>

        <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-gray-100">
          <div
            className={`h-full rounded-full transition-all ${
              budgetSummary.utilizationPct >= 85 ? 'bg-red-500' : 'bg-[#FC8019]'
            }`}
            style={{ width: `${budgetSummary.utilizationPct}%` }}
          />
        </div>

        <div className="mt-2.5 grid grid-cols-3 gap-2 text-center text-[11px]">
          <div className="rounded-xl bg-[#FAFAFB] p-2">
            <p className="text-[#686B78]">Spent</p>
            <p className="font-extrabold text-[#1C1E24]">
              ₹{budgetSummary.spentThisMonth.toLocaleString('en-IN')}
            </p>
          </div>
          <div className="rounded-xl bg-[#FAFAFB] p-2">
            <p className="text-[#686B78]">Days Left</p>
            <p className="font-extrabold text-[#1C1E24]">{budgetSummary.daysLeft}</p>
          </div>
          <div className="rounded-xl bg-[#FAFAFB] p-2">
            <p className="text-[#686B78]">Projected</p>
            <p
              className={`font-extrabold ${
                budgetSummary.projectedMonthEndSpend > budgetSummary.monthlyBudget
                  ? 'text-red-600'
                  : 'text-[#1BA672]'
              }`}
            >
              ₹{budgetSummary.projectedMonthEndSpend.toLocaleString('en-IN')}
            </p>
          </div>
        </div>

        {budgetSummary.warningText && (
          <div className="mt-3 flex items-start gap-2 rounded-2xl border border-red-200 bg-red-50 p-3 text-xs text-red-800">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
            <p className="font-semibold">{budgetSummary.warningText}</p>
          </div>
        )}
      </div>

      {/* Ask Agent for Budget Plan */}
      <form
        onSubmit={handleAsk}
        className="flex items-center gap-2 rounded-2xl border border-gray-200 bg-white p-2 shadow-sm"
      >
        <input
          type="text"
          value={promptInput}
          onChange={(e) => setPromptInput(e.target.value)}
          placeholder="Ask Autopilot (e.g. 'Dinner under ₹100')"
          className="flex-1 bg-transparent px-2 text-xs font-medium focus:outline-none"
        />
        <button
          type="submit"
          disabled={loadingSuggest}
          className="inline-flex items-center gap-1 rounded-xl bg-[#FC8019] px-3 py-2 text-xs font-extrabold text-white disabled:opacity-60"
        >
          <Send className="h-3.5 w-3.5" /> {loadingSuggest ? 'Thinking' : 'Plan'}
        </button>
      </form>

      {agentHeadline && (
        <div className="flex items-start gap-2 rounded-2xl border border-orange-200 bg-orange-50/70 p-3 text-xs font-semibold text-[#1C1E24]">
          <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#FC8019]" />
          <p>{agentHeadline}</p>
        </div>
      )}

      {/* Cheaper Instamart + Food Combos */}
      <div className="rounded-3xl border border-gray-200 bg-white p-4 shadow-sm">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <Package className="h-4 w-4 text-[#FC8019]" />
            <h3 className="text-sm font-extrabold text-[#1C1E24]">
              Cheaper Instamart Combos
            </h3>
          </div>
          <button
            type="button"
            disabled={loadingSuggest}
            onClick={() => onAskBudgetAgent()}
            className="text-xs font-bold text-[#FC8019]"
          >
            Refresh
          </button>
        </div>

        <div className="space-y-2.5">
          {instamartCombos.map((item) => {
            const totalWithBatch = item.price + 9;
            const fits = !budgetSummary.isOverLimit && totalWithBatch <= budgetSummary.remaining;
            return (
              <div
                key={item.id}
                className="flex items-center gap-3 rounded-2xl border border-gray-100 bg-[#FAFAFB] p-2.5"
              >
                <FoodImage
                  src={item.imageUrl}
                  alt={item.name}
                  className="h-14 w-14 shrink-0 rounded-xl"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <VegMark veg={item.veg} />
                    <p className="truncate text-xs font-extrabold text-[#1C1E24]">
                      {item.name}
                    </p>
                  </div>
                  <p className="text-[11px] text-[#686B78]">{item.comboTip}</p>
                  <p className="mt-0.5 text-[11px] font-bold text-[#1BA672]">
                    ₹{item.price}{' '}
                    <span className="font-normal text-gray-400 line-through">
                      ₹{item.mrp}
                    </span>{' '}
                    · {item.unit}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onSelectOrderDraft({
                      restaurantId: 'swiggy_instamart',
                      restaurantName: 'Swiggy Instamart',
                      items: [
                        {
                          id: item.id,
                          name: item.name,
                          price: item.price,
                          qty: 1,
                          sourceType: 'instamart',
                        },
                      ],
                    })
                  }
                  className={`shrink-0 rounded-xl px-3 py-2 text-[11px] font-extrabold text-white ${
                    fits ? 'bg-[#1BA672] hover:bg-emerald-700' : 'bg-red-600'
                  }`}
                >
                  ADD ₹{item.price}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Budget-Fit Food Meals */}
      {suggestions.length > 0 && (
        <div className="rounded-3xl border border-gray-200 bg-white p-4 shadow-sm">
          <h3 className="mb-2.5 text-sm font-extrabold text-[#1C1E24]">
            Budget-Safe Swiggy Food
          </h3>
          <div className="space-y-2">
            {suggestions.map(({ item, reason, batchedTotal, fitsBudget }) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-2 rounded-2xl border border-gray-100 p-2.5"
              >
                <div className="min-w-0">
                  <p className="truncate text-xs font-extrabold text-[#1C1E24]">
                    {item.name}
                  </p>
                  <p className="truncate text-[11px] text-[#686B78]">{reason}</p>
                </div>
                <button
                  type="button"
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
                  className={`shrink-0 rounded-xl px-3 py-1.5 text-[11px] font-extrabold text-white ${
                    fitsBudget ? 'bg-[#FC8019]' : 'bg-red-600'
                  }`}
                >
                  ₹{batchedTotal}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Hard Stop Demo Card */}
      <div className="rounded-3xl border border-red-200 bg-red-50/60 p-4">
        <div className="flex items-start gap-2.5">
          <AlertOctagon className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
          <div className="flex-1">
            <h3 className="text-xs font-extrabold text-red-900">
              Test Hard-Stop Protection
            </h3>
            <p className="mt-0.5 text-[11px] text-red-800">
              Switch to <strong>Riya · Day 22 (₹450 left)</strong> or try ordering a
              ₹549 Squad Handi to verify Autopilot refuses over-budget carts.
            </p>
            <button
              type="button"
              onClick={() =>
                onSelectOrderDraft({
                  restaurantId: 'rest_biryani_blues',
                  restaurantName: 'Biryani Blues Campus',
                  items: [
                    {
                      id: 'food_family_feast_pack',
                      name: 'Hostel Squad Biryani Handi (Serves 3)',
                      price: 549,
                      qty: 1,
                      sourceType: 'food',
                    },
                  ],
                })
              }
              className="mt-2.5 rounded-xl bg-red-600 px-3 py-1.5 text-[11px] font-extrabold text-white hover:bg-red-700"
            >
              Try ₹549 Over-Budget Order
            </button>
          </div>
        </div>
      </div>

      {/* Orders & Live Trackers */}
      {orders.length > 0 && (
        <div className="space-y-2.5">
          <h3 className="px-1 text-xs font-extrabold uppercase tracking-wide text-[#686B78]">
            Recent Orders
          </h3>
          {orders.slice(0, 2).map((order) => (
            <LiveTrackerCard
              key={order.id}
              order={order}
              updating={updatingOrder}
              onAdvanceStage={onAdvanceOrderStage}
            />
          ))}
        </div>
      )}
    </div>
  );
}
