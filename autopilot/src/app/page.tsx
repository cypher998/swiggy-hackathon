'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  ChevronDown,
  Home,
  SlidersHorizontal,
  Terminal,
  Users,
  UtensilsCrossed,
  Wallet,
} from 'lucide-react';
import {
  AppState,
  BatchSlot,
  ImpactAssumptions,
  InstamartItem,
  MessDishRating,
  OrderLineItem,
  PersonaPreset,
  RestaurantOption,
  ScoredMeal,
  UserProfile,
} from '@/types/autopilot';
import { BudgetSummary } from '@/lib/scoring';
import { SuggestedFoodPick } from '@/lib/agent/orchestrator';
import { OnboardingSheet } from '@/components/OnboardingSheet';
import { AgentDrawer } from '@/components/AgentDrawer';
import { AppTab, HomeView } from '@/components/HomeView';
import { MessView } from '@/components/MessView';
import { BudgetView } from '@/components/BudgetView';
import { SquadView } from '@/components/SquadView';
import { ImpactView } from '@/components/ImpactView';
import { OrderConfirmSheet, PendingCartDraft } from '@/components/OrderConfirmSheet';

interface StatePayload {
  state: AppState;
  mode: 'mock' | 'mcp';
  hasMcpToken: boolean;
  mcpFallbackReason: string | null;
  personas: PersonaPreset[];
  scoredMeals: ScoredMeal[];
  budgetSummary: BudgetSummary;
  batchSlots: BatchSlot[];
  restaurants: RestaurantOption[];
  instamartCombos: InstamartItem[];
}

export default function AutopilotPage() {
  const [data, setData] = useState<StatePayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [onboardingOpen, setOnboardingOpen] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [switchingPersona, setSwitchingPersona] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  // Phase 2 states
  const [suggestions, setSuggestions] = useState<SuggestedFoodPick[]>([]);
  const [agentInstamart, setAgentInstamart] = useState<InstamartItem[]>([]);
  const [agentHeadline, setAgentHeadline] = useState<string | null>(null);
  const [loadingSuggest, setLoadingSuggest] = useState(false);
  const [pendingDraft, setPendingDraft] = useState<PendingCartDraft | null>(null);
  const [placingOrder, setPlacingOrder] = useState(false);
  const [orderError, setOrderError] = useState<string | null>(null);
  const [updatingOrder, setUpdatingOrder] = useState(false);

  const fetchState = useCallback(async () => {
    try {
      const res = await fetch('/api/state', { cache: 'no-store' });
      if (!res.ok) throw new Error('Failed to load Autopilot state');
      const payload = (await res.json()) as StatePayload;
      setData(payload);
      if (payload.state.profile.segment === 'day_scholar' && activeTab === 'mess') {
        setActiveTab('home');
      }
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setLoading(false);
    }
  }, [activeTab]);

  useEffect(() => {
    fetchState();
  }, [fetchState]);

  const requestAgentSuggestions = useCallback(
    async (
      goal: 'mess_backup' | 'budget_combos' | 'ask',
      opts?: { mealId?: string; prompt?: string }
    ) => {
      setLoadingSuggest(true);
      try {
        const res = await fetch('/api/agent/suggest', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            goal,
            mealId: opts?.mealId,
            prompt: opts?.prompt,
          }),
        });
        if (!res.ok) throw new Error('Agent failed to generate suggestions');
        const payload = (await res.json()) as {
          headline: string;
          suggestions: SuggestedFoodPick[];
          instamartCombos: InstamartItem[];
        };
        setAgentHeadline(payload.headline);
        setSuggestions(payload.suggestions);
        setAgentInstamart(payload.instamartCombos);
        await fetchState();
      } finally {
        setLoadingSuggest(false);
      }
    },
    [fetchState]
  );

  // Auto-poll live order tracking every 12s when an order is active
  useEffect(() => {
    const latest = data?.state.orders[0];
    if (!latest || latest.status === 'delivered') return;

    const timer = setInterval(async () => {
      try {
        await fetch('/api/orders', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ orderId: latest.id, advance: false }),
        });
        await fetchState();
      } catch {
        // Ignore transient polling failures
      }
    }, 12000);

    return () => clearInterval(timer);
  }, [data?.state.orders, fetchState]);

  // Auto-load tailored suggestions when switching into Mess or Budget tab if empty
  useEffect(() => {
    if (!data) return;
    if ((activeTab === 'mess' || activeTab === 'budget') && suggestions.length === 0) {
      requestAgentSuggestions(
        activeTab === 'mess' ? 'mess_backup' : 'budget_combos'
      );
    }
  }, [activeTab, data, suggestions.length, requestAgentSuggestions]);

  const handleSaveProfile = async (patch: Partial<UserProfile>) => {
    setSavingProfile(true);
    try {
      const res = await fetch('/api/profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      });
      if (!res.ok) throw new Error('Failed to update profile');
      setSuggestions([]);
      setAgentHeadline(null);
      await fetchState();
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSelectPersona = async (personaId: string) => {
    setSwitchingPersona(true);
    try {
      const res = await fetch('/api/persona', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ personaId }),
      });
      if (!res.ok) throw new Error('Failed to switch persona');
      setSuggestions([]);
      setAgentHeadline(null);
      await fetchState();
    } finally {
      setSwitchingPersona(false);
    }
  };

  const handleRateDish = async (dish: string, rating: MessDishRating) => {
    const res = await fetch('/api/mess/rate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ dish, rating }),
    });
    if (res.ok) {
      await fetchState();
    }
  };

  const handleParseMenu = async (payload: {
    rawText?: string;
    imageBase64?: string;
    mediaType?: string;
  }): Promise<string> => {
    const res = await fetch('/api/mess/parse', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const json = (await res.json()) as { note?: string; error?: string };
    await fetchState();
    return json.note ?? json.error ?? 'Menu updated.';
  };

  const handleConfirmOrder = async (payload: {
    restaurantId: string;
    restaurantName: string;
    items: OrderLineItem[];
    batchSlotId: string | null;
    paymentMode: 'COD' | 'TEST_MODE';
  }) => {
    setPlacingOrder(true);
    setOrderError(null);
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        blocked?: boolean;
        reason?: string;
      };
      if (!res.ok || json.blocked) {
        setOrderError(json.reason ?? 'Order blocked by Budget Guard.');
        await fetchState();
        return;
      }
      setPendingDraft(null);
      setSuggestions([]);
      await fetchState();
    } finally {
      setPlacingOrder(false);
    }
  };

  const handleAdvanceOrderStage = async (orderId: string) => {
    setUpdatingOrder(true);
    try {
      await fetch('/api/orders', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId, advance: true }),
      });
      await fetchState();
    } finally {
      setUpdatingOrder(false);
    }
  };

  const handleSaveAssumptions = async (next: ImpactAssumptions) => {
    const res = await fetch('/api/impact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(next),
    });
    if (res.ok) {
      await fetchState();
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F4F5F7] p-6">
        <div className="w-full max-w-[420px] space-y-3 rounded-3xl bg-white p-6 shadow-sm">
          <div className="h-6 w-40 animate-pulse rounded-lg bg-orange-100" />
          <div className="h-24 animate-pulse rounded-2xl bg-gray-100" />
          <div className="h-36 animate-pulse rounded-2xl bg-gray-100" />
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F4F5F7] p-6">
        <div className="w-full max-w-[420px] rounded-3xl border border-red-200 bg-white p-6 text-center shadow-sm">
          <p className="text-sm font-bold text-red-700">{error ?? 'Failed to load'}</p>
          <button
            type="button"
            onClick={fetchState}
            className="mt-3 rounded-xl bg-[#FC8019] px-4 py-2 text-xs font-bold text-white"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  const {
    state,
    mode,
    hasMcpToken,
    mcpFallbackReason,
    personas,
    scoredMeals,
    budgetSummary,
    batchSlots,
    restaurants,
    instamartCombos,
  } = data;
  const { profile } = state;

  const navItems: { id: AppTab; label: string; icon: typeof Home }[] = [
    { id: 'home', label: 'Home', icon: Home },
    ...(profile.segment !== 'day_scholar'
      ? [
          {
            id: 'mess' as const,
            label: profile.segment === 'hostel_mess' ? 'Mess' : 'Batches',
            icon: UtensilsCrossed,
          },
        ]
      : []),
    { id: 'budget', label: 'Budget', icon: Wallet },
    { id: 'squad', label: 'Squad', icon: Users },
    { id: 'impact', label: 'Impact', icon: BarChart3 },
  ];

  return (
    <div className="min-h-screen bg-[#EEF0F4] lg:py-6">
      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-6 lg:grid-cols-[430px_1fr] lg:px-6">
        {/* Mobile-First Swiggy App Frame */}
        <div className="relative mx-auto flex min-h-screen w-full max-w-[430px] flex-col bg-[#F4F5F7] shadow-xl lg:min-h-[820px] lg:overflow-hidden lg:rounded-[34px] lg:border lg:border-gray-200">
          {/* Swiggy-styled Header */}
          <header className="sticky top-0 z-30 border-b border-gray-100 bg-white px-4 py-3">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setOnboardingOpen(true)}
                className="flex min-w-0 items-center gap-2.5 text-left"
              >
                <img
                  src="/images/Swiggy.png"
                  alt="Swiggy"
                  className="h-8 w-8 shrink-0 rounded-xl object-contain"
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="truncate text-sm font-extrabold text-[#1C1E24]">
                      {profile.campusDropPoint}
                    </span>
                    <ChevronDown className="h-4 w-4 shrink-0 text-[#FC8019]" />
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="rounded bg-orange-50 px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-[#FC8019]">
                      Autopilot
                    </span>
                    <span className="text-[11px] font-medium text-[#686B78]">
                      {mode === 'mock' ? 'Simulated MCP' : 'Swiggy MCP Live'}
                    </span>
                  </div>
                </div>
              </button>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setMobileDrawerOpen(true)}
                  className="flex items-center gap-1 rounded-full border border-gray-200 bg-gray-50 px-2.5 py-1.5 text-[11px] font-bold text-[#1C1E24] lg:hidden"
                >
                  <Terminal className="h-3.5 w-3.5 text-[#FC8019]" /> Agent
                </button>
                <button
                  type="button"
                  onClick={() => setOnboardingOpen(true)}
                  aria-label="Profile settings"
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-gray-200 bg-white text-[#1C1E24] hover:bg-gray-50"
                >
                  <SlidersHorizontal className="h-4 w-4" />
                </button>
              </div>
            </div>
          </header>

          {/* Main Scrollable Content */}
          <main className="flex-1 overflow-y-auto px-4 pt-4">
            {activeTab === 'home' && (
              <HomeView
                profile={profile}
                budgetSummary={budgetSummary}
                scoredMeals={scoredMeals}
                batchSlots={batchSlots}
                restaurants={restaurants}
                squadPoll={state.squadPoll}
                orders={state.orders}
                updatingOrder={updatingOrder}
                onNavigateTab={setActiveTab}
                onOpenOnboarding={() => setOnboardingOpen(true)}
                onSelectOrderDraft={(draft) => {
                  setOrderError(null);
                  setPendingDraft(draft);
                }}
                onAdvanceOrderStage={handleAdvanceOrderStage}
              />
            )}

            {activeTab === 'mess' && (
              <MessView
                profile={profile}
                scoredMeals={scoredMeals}
                dishRatings={state.dishRatings}
                batchSlots={batchSlots}
                orders={state.orders}
                suggestions={suggestions}
                agentHeadline={agentHeadline}
                loadingSuggest={loadingSuggest}
                updatingOrder={updatingOrder}
                onRateDish={handleRateDish}
                onParseMenu={handleParseMenu}
                onRequestSuggestions={(mealId) =>
                  requestAgentSuggestions('mess_backup', { mealId })
                }
                onSelectOrderDraft={(draft) => {
                  setOrderError(null);
                  setPendingDraft(draft);
                }}
                onAdvanceOrderStage={handleAdvanceOrderStage}
              />
            )}

            {activeTab === 'budget' && (
              <BudgetView
                profile={profile}
                budgetSummary={budgetSummary}
                suggestions={suggestions}
                instamartCombos={
                  agentInstamart.length > 0 ? agentInstamart : instamartCombos
                }
                agentHeadline={agentHeadline}
                orders={state.orders}
                loadingSuggest={loadingSuggest}
                updatingOrder={updatingOrder}
                onAskBudgetAgent={(prompt) =>
                  requestAgentSuggestions(prompt ? 'ask' : 'budget_combos', { prompt })
                }
                onSelectOrderDraft={(draft) => {
                  setOrderError(null);
                  setPendingDraft(draft);
                }}
                onAdvanceOrderStage={handleAdvanceOrderStage}
              />
            )}

            {activeTab === 'squad' && (
              <SquadView squadPoll={state.squadPoll} onRefreshState={fetchState} />
            )}

            {activeTab === 'impact' && (
              <ImpactView
                assumptions={state.impactAssumptions}
                onSaveAssumptions={handleSaveAssumptions}
              />
            )}
          </main>

          {/* Bottom Tab Navigation */}
          <nav className="sticky bottom-0 z-30 border-t border-gray-200 bg-white px-2 py-1.5">
            <div className="flex items-center justify-around">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    className={`flex flex-1 flex-col items-center gap-0.5 rounded-xl py-1.5 text-[11px] font-bold transition ${
                      active ? 'text-[#FC8019]' : 'text-[#686B78] hover:text-[#1C1E24]'
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </nav>
        </div>

        {/* Desktop Side Panel: Demo Controls + What the Agent Did */}
        <div className="hidden lg:block">
          <AgentDrawer
            mode={mode}
            hasMcpToken={hasMcpToken}
            mcpFallbackReason={mcpFallbackReason}
            activePersonaId={state.activePersonaId}
            personas={personas}
            logs={state.agentLogs}
            switchingPersona={switchingPersona}
            onSelectPersona={handleSelectPersona}
            onOpenOnboarding={() => setOnboardingOpen(true)}
            onRefreshState={fetchState}
          />
        </div>
      </div>

      {/* Mobile Drawer for Agent Logs & Personas */}
      {mobileDrawerOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 lg:hidden">
          <div className="max-h-[85vh] w-full max-w-[430px] overflow-y-auto rounded-t-3xl bg-[#F4F5F7] p-4">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-sm font-extrabold text-[#1C1E24]">
                Demo Controls & Agent Drawer
              </span>
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(false)}
                className="rounded-full bg-white px-3 py-1 text-xs font-bold text-[#1C1E24]"
              >
                Close
              </button>
            </div>
            <AgentDrawer
              mode={mode}
              hasMcpToken={hasMcpToken}
              mcpFallbackReason={mcpFallbackReason}
              activePersonaId={state.activePersonaId}
              personas={personas}
              logs={state.agentLogs}
              switchingPersona={switchingPersona}
              onSelectPersona={handleSelectPersona}
              onOpenOnboarding={() => {
                setMobileDrawerOpen(false);
                setOnboardingOpen(true);
              }}
              onRefreshState={fetchState}
            />
          </div>
        </div>
      )}

      {/* Onboarding & Profile Modal */}
      <OnboardingSheet
        key={`${profile.id}-${profile.segment}-${profile.monthlyBudget}-${profile.campusDropPoint}`}
        open={onboardingOpen}
        profile={profile}
        saving={savingProfile}
        onClose={() => setOnboardingOpen(false)}
        onSave={handleSaveProfile}
      />

      {/* Explicit Order Confirmation Modal */}
      <OrderConfirmSheet
        draft={pendingDraft}
        batchSlots={batchSlots}
        dropPoint={profile.campusDropPoint}
        budgetSummary={budgetSummary}
        submitting={placingOrder}
        serverError={orderError}
        onClose={() => {
          setOrderError(null);
          setPendingDraft(null);
        }}
        onConfirm={handleConfirmOrder}
      />
    </div>
  );
}
