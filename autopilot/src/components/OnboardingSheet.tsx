'use client';

import { useState } from 'react';
import { Check, MapPin, ShieldCheck, Sparkles, UtensilsCrossed, X } from 'lucide-react';
import { DietaryPref, UserProfile, UserSegment } from '@/types/autopilot';

interface OnboardingSheetProps {
  open: boolean;
  profile: UserProfile;
  saving: boolean;
  onClose: () => void;
  onSave: (patch: Partial<UserProfile>) => Promise<void>;
}

const SEGMENTS: {
  id: UserSegment;
  title: string;
  subtitle: string;
  modules: string;
}[] = [
  {
    id: 'hostel_mess',
    title: 'Hostel with mess paid',
    subtitle: 'Prepaid mess fee sunk. Only order when mess menu is bad.',
    modules: 'Mess Backup + Budget Guard + Squad Dineout',
  },
  {
    id: 'hostel_no_mess',
    title: 'Hostel without mess',
    subtitle: 'Order daily meals & late-night staples in ₹9 campus batches.',
    modules: 'Batch Meals + Budget Guard + Squad Dineout',
  },
  {
    id: 'day_scholar',
    title: 'Day scholar',
    subtitle: 'Commute to college. Track pocket money & group hangouts.',
    modules: 'Budget Guard + Squad Dineout (Mess hidden)',
  },
];

const BUDGET_PRESETS = [2500, 3500, 4000, 6000];
const DROP_PRESETS = [
  'Hostel Block C Gate',
  'Girls Hostel Gate 2',
  'Main Academic Block',
  'PG Lane North Gate',
];
const CUISINE_OPTIONS = ['North Indian', 'South Indian', 'Bowls', 'Biryani', 'Rolls'];

export function OnboardingSheet({
  open,
  profile,
  saving,
  onClose,
  onSave,
}: OnboardingSheetProps) {
  const [segment, setSegment] = useState<UserSegment>(profile.segment);
  const [monthlyBudget, setMonthlyBudget] = useState<number>(profile.monthlyBudget);
  const [dietaryPref, setDietaryPref] = useState<DietaryPref>(profile.dietaryPref);
  const [campusDropPoint, setCampusDropPoint] = useState<string>(profile.campusDropPoint);
  const [preferredCuisines, setPreferredCuisines] = useState<string[]>(
    profile.preferredCuisines
  );

  if (!open) return null;

  const toggleCuisine = (c: string) => {
    setPreferredCuisines((prev) =>
      prev.includes(c)
        ? prev.length > 1
          ? prev.filter((item) => item !== c)
          : prev
        : [...prev, c]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSave({
      segment,
      monthlyBudget,
      dietaryPref,
      campusDropPoint,
      preferredCuisines,
      onboarded: true,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-[2px] sm:items-center">
      <div className="max-h-[92vh] w-full max-w-[440px] overflow-y-auto rounded-t-3xl bg-white p-5 shadow-2xl sm:rounded-3xl">
        <div className="mb-4 flex items-start justify-between">
          <div>
            <span className="inline-flex items-center gap-1 rounded-full bg-orange-50 px-2.5 py-0.5 text-[11px] font-bold text-[#FC8019]">
              <Sparkles className="h-3 w-3" /> Student Profile Setup
            </span>
            <h2 className="mt-1.5 text-lg font-extrabold text-[#1C1E24]">
              Tailor Autopilot to your campus life
            </h2>
            <p className="text-xs text-[#686B78]">
              Your home screen and agent rules adapt instantly.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close setup"
            className="rounded-full p-1.5 text-[#686B78] hover:bg-gray-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-[#686B78]">
              1. Who are you?
            </label>
            <div className="space-y-2">
              {SEGMENTS.map((seg) => {
                const active = segment === seg.id;
                return (
                  <button
                    key={seg.id}
                    type="button"
                    onClick={() => setSegment(seg.id)}
                    className={`w-full rounded-2xl border p-3 text-left transition ${
                      active
                        ? 'border-[#FC8019] bg-orange-50/60 ring-1 ring-[#FC8019]'
                        : 'border-gray-200 bg-white hover:border-gray-300'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold text-[#1C1E24]">{seg.title}</span>
                      {active && (
                        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#FC8019] text-white">
                          <Check className="h-3 w-3" />
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs text-[#686B78]">{seg.subtitle}</p>
                    <p className="mt-1 text-[11px] font-semibold text-[#FC8019]">
                      {seg.modules}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-[#686B78]">
              2. Monthly Swiggy + Pocket Food Budget (₹)
            </label>
            <div className="mb-2 flex flex-wrap gap-2">
              {BUDGET_PRESETS.map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => setMonthlyBudget(amt)}
                  className={`rounded-full border px-3 py-1 text-xs font-bold transition ${
                    monthlyBudget === amt
                      ? 'border-[#FC8019] bg-[#FC8019] text-white'
                      : 'border-gray-200 bg-white text-[#1C1E24] hover:border-gray-300'
                  }`}
                >
                  ₹{amt.toLocaleString('en-IN')}
                </button>
              ))}
            </div>
            <input
              type="number"
              min={500}
              max={20000}
              step={100}
              value={monthlyBudget}
              onChange={(e) => setMonthlyBudget(Number(e.target.value))}
              className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm font-semibold focus:border-[#FC8019] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-[#686B78]">
              3. Dietary Preference
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'veg', label: 'Pure Veg' },
                  { id: 'veg_egg', label: 'Veg + Egg' },
                  { id: 'non_veg', label: 'Non-Veg' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setDietaryPref(opt.id)}
                  className={`rounded-xl border py-2 text-xs font-bold transition ${
                    dietaryPref === opt.id
                      ? 'border-[#1BA672] bg-emerald-50 text-[#1BA672]'
                      : 'border-gray-200 text-[#1C1E24] hover:border-gray-300'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1.5 flex items-center gap-1 text-xs font-bold uppercase tracking-wide text-[#686B78]">
              <UtensilsCrossed className="h-3.5 w-3.5" /> 4. Preferred Cuisines
            </label>
            <div className="flex flex-wrap gap-1.5">
              {CUISINE_OPTIONS.map((c) => {
                const selected = preferredCuisines.includes(c);
                return (
                  <button
                    key={c}
                    type="button"
                    onClick={() => toggleCuisine(c)}
                    className={`rounded-full border px-2.5 py-1 text-xs font-semibold transition ${
                      selected
                        ? 'border-[#FC8019] bg-orange-50 text-[#FC8019]'
                        : 'border-gray-200 text-[#686B78]'
                    }`}
                  >
                    {c}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="mb-1.5 flex items-center gap-1 text-xs font-bold uppercase tracking-wide text-[#686B78]">
              <MapPin className="h-3.5 w-3.5" /> 5. Campus Drop Point
            </label>
            <div className="mb-2 flex flex-wrap gap-1.5">
              {DROP_PRESETS.map((dp) => (
                <button
                  key={dp}
                  type="button"
                  onClick={() => setCampusDropPoint(dp)}
                  className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold ${
                    campusDropPoint === dp
                      ? 'border-[#1C1E24] bg-[#1C1E24] text-white'
                      : 'border-gray-200 text-[#686B78]'
                  }`}
                >
                  {dp}
                </button>
              ))}
            </div>
            <input
              type="text"
              value={campusDropPoint}
              onChange={(e) => setCampusDropPoint(e.target.value)}
              placeholder="e.g., Hostel Block C Gate"
              className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm font-medium focus:border-[#FC8019] focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-2 rounded-xl bg-emerald-50/70 p-2.5 text-[11px] text-emerald-900">
            <ShieldCheck className="h-4 w-4 shrink-0 text-[#1BA672]" />
            <span>
              Autopilot enforces a hard stop at ₹{monthlyBudget.toLocaleString('en-IN')} and
              always asks before confirming any order.
            </span>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full rounded-2xl bg-[#FC8019] py-3 text-sm font-extrabold text-white shadow-sm transition hover:bg-[#E26D0C] disabled:opacity-60"
          >
            {saving ? 'Saving profile...' : 'Save & Adapt Home Screen'}
          </button>
        </form>
      </div>
    </div>
  );
}
