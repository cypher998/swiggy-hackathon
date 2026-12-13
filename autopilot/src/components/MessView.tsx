'use client';

import { useState } from 'react';
import {
  AlertTriangle,
  Camera,
  Check,
  FileText,
  Sparkles,
  Star,
  ThumbsDown,
  ThumbsUp,
  Upload,
} from 'lucide-react';
import {
  BatchSlot,
  MessDishRating,
  ScoredMeal,
  TrackedOrder,
  UserProfile,
} from '@/types/autopilot';
import { SAMPLE_MESS_TEXT } from '@/lib/seed';
import { SuggestedFoodPick } from '@/lib/agent/orchestrator';
import { VegMark } from './VegMark';
import { FoodImage } from './FoodImage';
import { LiveTrackerCard } from './LiveTrackerCard';
import { PendingCartDraft } from './OrderConfirmSheet';

interface MessViewProps {
  profile: UserProfile;
  scoredMeals: ScoredMeal[];
  dishRatings: Record<string, MessDishRating>;
  batchSlots: BatchSlot[];
  orders: TrackedOrder[];
  suggestions: SuggestedFoodPick[];
  agentHeadline: string | null;
  loadingSuggest: boolean;
  updatingOrder: boolean;
  onRateDish: (dish: string, rating: MessDishRating) => Promise<void>;
  onParseMenu: (payload: {
    rawText?: string;
    imageBase64?: string;
    mediaType?: string;
  }) => Promise<string>;
  onRequestSuggestions: (mealId?: string) => Promise<void>;
  onSelectOrderDraft: (draft: PendingCartDraft) => void;
  onAdvanceOrderStage: (orderId: string) => void;
}

export function MessView({
  profile,
  scoredMeals,
  dishRatings,
  orders,
  suggestions,
  agentHeadline,
  loadingSuggest,
  updatingOrder,
  onRateDish,
  onParseMenu,
  onRequestSuggestions,
  onSelectOrderDraft,
  onAdvanceOrderStage,
}: MessViewProps) {
  const [filterMode, setFilterMode] = useState<'high_skip' | 'all'>('high_skip');
  const [showUploader, setShowUploader] = useState(false);
  const [menuText, setMenuText] = useState(SAMPLE_MESS_TEXT);
  const [parsing, setParsing] = useState(false);
  const [parseNote, setParseNote] = useState<string | null>(null);
  const [selectedMealId, setSelectedMealId] = useState<string | null>(
    scoredMeals.find((m) => m.skipLabel === 'High')?.id ?? scoredMeals[0]?.id ?? null
  );

  const visibleMeals =
    filterMode === 'high_skip'
      ? scoredMeals.filter((m) => m.skipLabel !== 'Low')
      : scoredMeals;

  const latestOrder = orders[0];

  const handleTextParse = async () => {
    setParsing(true);
    try {
      const note = await onParseMenu({ rawText: menuText });
      setParseNote(note);
      setShowUploader(false);
    } finally {
      setParsing(false);
    }
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setParsing(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('Failed to read image'));
        reader.readAsDataURL(file);
      });
      const note = await onParseMenu({
        imageBase64: dataUrl,
        mediaType: file.type || 'image/jpeg',
      });
      setParseNote(note);
      setShowUploader(false);
    } finally {
      setParsing(false);
    }
  };

  return (
    <div className="space-y-4 pb-6">
      {/* Live Tracker if an order exists */}
      {latestOrder && (
        <LiveTrackerCard
          order={latestOrder}
          updating={updatingOrder}
          onAdvanceStage={onAdvanceOrderStage}
        />
      )}

      {/* Header + Menu Upload Toggle */}
      <div className="rounded-3xl border border-gray-200 bg-white p-4 shadow-sm">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="text-base font-extrabold text-[#1C1E24]">
              {profile.segment === 'hostel_mess'
                ? 'Weekly Mess Backup'
                : 'Campus Batch Meal Planner'}
            </h2>
            <p className="mt-0.5 text-xs text-[#686B78]">
              {profile.segment === 'hostel_mess'
                ? 'Rate dishes once. High-skip meals trigger ₹9 batched backups.'
                : 'Schedule meals into ₹9 campus drop slots.'}
            </p>
          </div>
          {profile.segment === 'hostel_mess' && (
            <button
              type="button"
              onClick={() => setShowUploader((v) => !v)}
              className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-orange-200 bg-orange-50 px-2.5 py-1.5 text-[11px] font-bold text-[#FC8019]"
            >
              <Upload className="h-3.5 w-3.5" />
              {showUploader ? 'Hide' : 'Upload Menu'}
            </button>
          )}
        </div>

        {parseNote && (
          <div className="mt-2.5 flex items-center gap-1.5 rounded-xl bg-emerald-50 px-3 py-2 text-[11px] font-semibold text-emerald-900">
            <Check className="h-3.5 w-3.5 text-[#1BA672]" /> {parseNote}
          </div>
        )}

        {/* Photo / Text Menu Uploader */}
        {showUploader && (
          <div className="mt-3 space-y-2.5 rounded-2xl border border-gray-200 bg-[#FAFAFB] p-3">
            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#1C1E24] px-3 py-2 text-xs font-bold text-white hover:bg-black">
                <Camera className="h-3.5 w-3.5 text-[#FC8019]" />
                Upload Mess Menu Photo (Vision)
                <input
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoUpload}
                  className="hidden"
                />
              </label>
              <button
                type="button"
                onClick={() => setMenuText(SAMPLE_MESS_TEXT)}
                className="inline-flex items-center gap-1 rounded-xl border border-gray-200 bg-white px-2.5 py-2 text-[11px] font-bold text-[#1C1E24]"
              >
                <FileText className="h-3.5 w-3.5 text-[#FC8019]" /> Load Sample 7-Day
              </button>
            </div>

            <textarea
              rows={5}
              value={menuText}
              onChange={(e) => setMenuText(e.target.value)}
              placeholder="Monday Lunch: Rajma Masala, Rice, Roti"
              className="w-full rounded-xl border border-gray-200 bg-white p-2.5 font-mono text-[11px] focus:border-[#FC8019] focus:outline-none"
            />

            <button
              type="button"
              disabled={parsing}
              onClick={handleTextParse}
              className="w-full rounded-xl bg-[#FC8019] py-2 text-xs font-extrabold text-white disabled:opacity-60"
            >
              {parsing ? 'Parsing Weekly Menu...' : 'Parse & Score Weekly Menu'}
            </button>
          </div>
        )}
      </div>

      {/* Meal Filter Pills */}
      {profile.segment === 'hostel_mess' && (
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setFilterMode('high_skip')}
            className={`rounded-full px-3.5 py-1.5 text-xs font-extrabold transition ${
              filterMode === 'high_skip'
                ? 'bg-[#1C1E24] text-white'
                : 'bg-white text-[#686B78] border border-gray-200'
            }`}
          >
            Skip Alerts ({scoredMeals.filter((m) => m.skipLabel !== 'Low').length})
          </button>
          <button
            type="button"
            onClick={() => setFilterMode('all')}
            className={`rounded-full px-3.5 py-1.5 text-xs font-extrabold transition ${
              filterMode === 'all'
                ? 'bg-[#1C1E24] text-white'
                : 'bg-white text-[#686B78] border border-gray-200'
            }`}
          >
            Full 7-Day Table ({scoredMeals.length})
          </button>
        </div>
      )}

      {/* Mess Meals List with One-Tap Dish Ratings */}
      {profile.segment === 'hostel_mess' && (
        <div className="space-y-2.5">
          {visibleMeals.length === 0 ? (
            <div className="rounded-3xl border border-gray-200 bg-white p-5 text-center shadow-sm">
              <p className="text-xs font-bold text-[#1C1E24]">
                No high-skip mess alerts right now!
              </p>
              <p className="mt-1 text-[11px] text-[#686B78]">
                Mark disliked dishes with 👎 in the full weekly menu to trigger alerts.
              </p>
              <button
                type="button"
                onClick={() => setFilterMode('all')}
                className="mt-3 rounded-xl bg-[#FC8019] px-4 py-1.5 text-xs font-extrabold text-white"
              >
                View Full 7-Day Table
              </button>
            </div>
          ) : (
            visibleMeals.map((meal) => {
              const isSelected = selectedMealId === meal.id;
              const badgeStyle =
                meal.skipLabel === 'High'
                  ? 'bg-red-50 text-red-700 border-red-200'
                  : meal.skipLabel === 'Medium'
                  ? 'bg-amber-50 text-amber-800 border-amber-200'
                  : 'bg-emerald-50 text-[#1BA672] border-emerald-200';

              return (
                <div
                  key={meal.id}
                  className={`rounded-3xl border bg-white p-3.5 shadow-sm transition ${
                    isSelected ? 'border-[#FC8019]' : 'border-gray-200'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-extrabold text-[#1C1E24]">
                        {meal.day} · {meal.mealType}{' '}
                        <span className="font-medium text-[#686B78]">
                          ({meal.timeLabel})
                        </span>
                      </p>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold ${badgeStyle}`}
                    >
                      {meal.skipLabel === 'High' && <AlertTriangle className="h-3 w-3" />}
                      {meal.skipProbability}% {meal.skipLabel} Skip
                    </span>
                  </div>

                  {/* Dish Chips (1-tap like / skip) */}
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {meal.dishes.map((dish) => {
                      const current = dishRatings[dish] ?? 'neutral';
                      return (
                        <div
                          key={dish}
                          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${
                            current === 'skip'
                              ? 'border-red-200 bg-red-50 text-red-800'
                              : current === 'like'
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                              : 'border-gray-200 bg-gray-50 text-[#1C1E24]'
                          }`}
                        >
                          <span>{dish}</span>
                          <button
                            type="button"
                            title="Like this dish"
                            onClick={() =>
                              onRateDish(dish, current === 'like' ? 'neutral' : 'like')
                            }
                            className={`rounded p-0.5 hover:bg-white ${
                              current === 'like' ? 'text-[#1BA672]' : 'text-gray-400'
                            }`}
                          >
                            <ThumbsUp className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            title="Skip this dish"
                            onClick={() =>
                              onRateDish(dish, current === 'skip' ? 'neutral' : 'skip')
                            }
                            className={`rounded p-0.5 hover:bg-white ${
                              current === 'skip' ? 'text-red-600' : 'text-gray-400'
                            }`}
                          >
                            <ThumbsDown className="h-3 w-3" />
                          </button>
                        </div>
                      );
                    })}
                  </div>

                  <p className="mt-2 text-[11px] text-[#686B78]">{meal.explanation}</p>

                  <button
                    type="button"
                    disabled={loadingSuggest}
                    onClick={() => {
                      setSelectedMealId(meal.id);
                      onRequestSuggestions(meal.id);
                    }}
                    className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-2xl bg-orange-50 py-2 text-xs font-extrabold text-[#FC8019] transition hover:bg-orange-100 disabled:opacity-60"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    {loadingSuggest && isSelected
                      ? 'Agent searching within budget...'
                      : `Find ₹9 Batched Swiggy Backups`}
                  </button>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Agent Suggestions Section */}
      <div className="rounded-3xl border border-orange-200 bg-white p-4 shadow-sm">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <Sparkles className="h-4 w-4 text-[#FC8019]" />
            <h3 className="text-sm font-extrabold text-[#1C1E24]">
              Autopilot Picks For You
            </h3>
          </div>
          <button
            type="button"
            disabled={loadingSuggest}
            onClick={() => onRequestSuggestions(selectedMealId ?? undefined)}
            className="text-xs font-bold text-[#FC8019] hover:underline"
          >
            {loadingSuggest ? 'Refreshing...' : 'Refresh'}
          </button>
        </div>

        {agentHeadline && (
          <p className="mt-1.5 rounded-xl bg-orange-50/70 px-3 py-2 text-[11px] font-semibold text-[#1C1E24]">
            {agentHeadline}
          </p>
        )}

        {suggestions.length === 0 ? (
          <div className="mt-3 rounded-2xl bg-gray-50 p-4 text-center">
            <p className="text-xs text-[#686B78]">
              Tap <strong>Find ₹9 Batched Swiggy Backups</strong> on any meal above to
              get 3 budget-safe picks.
            </p>
            <button
              type="button"
              onClick={() => onRequestSuggestions(selectedMealId ?? undefined)}
              className="mt-2.5 rounded-xl bg-[#FC8019] px-4 py-2 text-xs font-extrabold text-white"
            >
              Get Agent Suggestions
            </button>
          </div>
        ) : (
          <div className="mt-3 space-y-2.5">
            {suggestions.map(({ item, reason, batchedTotal, fitsBudget }) => (
              <div
                key={item.id}
                className="flex gap-3 rounded-2xl border border-gray-200 p-2.5"
              >
                <FoodImage
                  src={item.imageUrl}
                  alt={item.name}
                  className="h-20 w-20 shrink-0 rounded-xl"
                />
                <div className="flex min-w-0 flex-1 flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-1">
                      <VegMark veg={item.veg} hasEgg={item.hasEgg} />
                      <span className="inline-flex items-center gap-0.5 text-[10px] font-extrabold text-[#1BA672]">
                        <Star className="h-3 w-3 fill-current" /> {item.rating}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-xs font-extrabold text-[#1C1E24]">
                      {item.name}
                    </p>
                    <p className="truncate text-[10px] text-[#686B78]">
                      {item.restaurantName} · ₹{item.price} (+₹9 batch)
                    </p>
                    <p className="mt-1 text-[11px] font-medium text-[#4B4E5A]">
                      {reason}
                    </p>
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
                    className={`mt-2 w-full rounded-xl py-1.5 text-[11px] font-extrabold text-white ${
                      fitsBudget ? 'bg-[#FC8019] hover:bg-[#E26D0C]' : 'bg-red-600'
                    }`}
                  >
                    {fitsBudget
                      ? `Schedule Batch · ₹${batchedTotal}`
                      : `Review (Over Budget · ₹${batchedTotal})`}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
