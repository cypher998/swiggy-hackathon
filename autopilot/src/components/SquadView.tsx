'use client';

import { useState } from 'react';
import {
  Calendar,
  Check,
  CheckCircle2,
  Copy,
  MapPin,
  Plus,
  RotateCcw,
  Sparkles,
  Star,
  Users,
} from 'lucide-react';
import { DineoutRestaurant, SquadPoll } from '@/types/autopilot';
import { FoodImage } from './FoodImage';

interface SquadViewProps {
  squadPoll: SquadPoll;
  onRefreshState: () => Promise<void>;
}

const CUISINES = ['North Indian', 'Italian', 'Pan-Asian', 'South Indian'];

export function SquadView({ squadPoll, onRefreshState }: SquadViewProps) {
  const [copied, setCopied] = useState(false);
  const [showNewForm, setShowNewForm] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDate, setNewDate] = useState('Saturday · 8:00 PM');
  const [searching, setSearching] = useState(false);
  const [options, setOptions] = useState<DineoutRestaurant[]>([]);
  const [consensusText, setConsensusText] = useState<string | null>(null);
  const [selectedSlot, setSelectedSlot] = useState<{
    restaurant: DineoutRestaurant;
    slotTime: string;
    discountText: string;
  } | null>(null);
  const [bookingLoading, setBookingLoading] = useState(false);

  const votedCount = squadPoll.members.filter((m) => m.voted).length;
  const unlocked = votedCount >= 3;
  const booking = squadPoll.booking;

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(
        `https://autopilot.campus/poll/${squadPoll.shareCode}`
      );
    } catch {
      // Clipboard may be restricted in non-HTTPS contexts
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handlePollAction = async (body: Record<string, unknown>) => {
    await fetch('/api/squad/poll', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    await onRefreshState();
  };

  const handleCreatePoll = async (e: React.FormEvent) => {
    e.preventDefault();
    await handlePollAction({
      action: 'create',
      title: newTitle || 'Weekend Hostel Squad Dinner',
      targetDate: newDate,
    });
    setOptions([]);
    setSelectedSlot(null);
    setConsensusText(null);
    setShowNewForm(false);
    setNewTitle('');
  };

  const handleSearchDineout = async () => {
    setSearching(true);
    setSelectedSlot(null);
    try {
      const res = await fetch('/api/squad/search', { method: 'POST' });
      const json = (await res.json()) as {
        ok?: boolean;
        options?: DineoutRestaurant[];
        consensus?: {
          votedCount: number;
          totalMembers: number;
          topCuisine: string;
          avgBudgetPerPerson: number;
        };
      };
      if (json.ok && json.options) {
        setOptions(json.options);
        if (json.consensus) {
          setConsensusText(
            `Consensus (${json.consensus.votedCount}/${json.consensus.totalMembers}): ${json.consensus.topCuisine} · ~₹${json.consensus.avgBudgetPerPerson}/person`
          );
        }
        await onRefreshState();
      }
    } finally {
      setSearching(false);
    }
  };

  const handleConfirmBooking = async () => {
    if (!selectedSlot) return;
    setBookingLoading(true);
    try {
      const res = await fetch('/api/squad/book', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          restaurantId: selectedSlot.restaurant.id,
          restaurantName: selectedSlot.restaurant.name,
          area: selectedSlot.restaurant.area,
          slotTime: selectedSlot.slotTime,
          discountText: selectedSlot.discountText,
          avgCostForTwo: selectedSlot.restaurant.avgCostForTwo,
        }),
      });
      if (res.ok) {
        setSelectedSlot(null);
        await onRefreshState();
      }
    } finally {
      setBookingLoading(false);
    }
  };

  return (
    <div className="space-y-4 pb-6">
      {/* Header & Shareable Link */}
      <div className="rounded-3xl border border-gray-200 bg-white p-4 shadow-sm">
        <div className="flex items-start justify-between gap-2">
          <div>
            <span className="inline-flex items-center gap-1 rounded-full bg-orange-50 px-2.5 py-0.5 text-[10px] font-extrabold uppercase text-[#FC8019]">
              <Users className="h-3 w-3" /> Squad Dineout · {squadPoll.members.length} Friends
            </span>
            <h2 className="mt-1.5 text-base font-extrabold text-[#1C1E24]">
              {squadPoll.title}
            </h2>
            <p className="mt-0.5 flex items-center gap-1 text-xs text-[#686B78]">
              <Calendar className="h-3.5 w-3.5 text-[#FC8019]" /> {squadPoll.targetDate}
            </p>
          </div>
          <div className="flex gap-1">
            <button
              type="button"
              onClick={() => setShowNewForm((v) => !v)}
              title="Create new group poll"
              className="rounded-xl border border-gray-200 p-2 text-[#1C1E24] hover:bg-gray-50"
            >
              <Plus className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                setOptions([]);
                setSelectedSlot(null);
                setConsensusText(null);
                handlePollAction({ action: 'reset' });
              }}
              title="Reset seeded squad poll"
              className="rounded-xl border border-gray-200 p-2 text-[#686B78] hover:bg-gray-50"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="mt-3 flex items-center justify-between rounded-2xl bg-[#FAFAFB] px-3 py-2 text-xs">
          <code className="truncate font-mono text-[11px] font-semibold text-[#686B78]">
            autopilot.campus/poll/{squadPoll.shareCode}
          </code>
          <button
            type="button"
            onClick={handleCopyLink}
            className="ml-2 inline-flex shrink-0 items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-[11px] font-bold text-[#FC8019] shadow-xs"
          >
            {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
            {copied ? 'Copied' : 'Share Link'}
          </button>
        </div>

        {showNewForm && (
          <form onSubmit={handleCreatePoll} className="mt-3 space-y-2 border-t pt-3">
            <input
              type="text"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Group title (e.g. Hostel Block C Farewell)"
              className="w-full rounded-xl border border-gray-200 px-3 py-2 text-xs focus:border-[#FC8019] focus:outline-none"
            />
            <input
              type="text"
              value={newDate}
              onChange={(e) => setNewDate(e.target.value)}
              placeholder="Target date & time"
              className="w-full rounded-xl border border-gray-200 px-3 py-2 text-xs focus:border-[#FC8019] focus:outline-none"
            />
            <button
              type="submit"
              className="w-full rounded-xl bg-[#1C1E24] py-2 text-xs font-extrabold text-white"
            >
              Create New Group Poll
            </button>
          </form>
        )}
      </div>

      {/* Confirmed Booking & Bill Split Card */}
      {booking && (
        <div className="rounded-3xl border border-emerald-200 bg-gradient-to-br from-emerald-50 to-white p-4 shadow-sm">
          <div className="flex items-start justify-between">
            <div>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#1BA672] px-2.5 py-0.5 text-[10px] font-extrabold uppercase text-white">
                <CheckCircle2 className="h-3 w-3" /> Table Confirmed · {booking.source.toUpperCase()}
              </span>
              <h3 className="mt-1.5 text-base font-extrabold text-[#1C1E24]">
                {booking.restaurantName}
              </h3>
              <p className="text-xs text-[#686B78]">
                {booking.date} at <strong>{booking.slotTime}</strong> · Party of{' '}
                {booking.partySize}
              </p>
            </div>
            <div className="rounded-2xl bg-white px-3 py-1.5 text-right shadow-xs">
              <p className="text-[9px] font-bold uppercase text-[#686B78]">Code</p>
              <p className="font-mono text-xs font-extrabold text-[#1C1E24]">
                {booking.confirmationCode}
              </p>
            </div>
          </div>

          <div className="mt-3 rounded-2xl border border-emerald-200 bg-white p-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[#686B78]">
                Est. Total ({booking.discountText})
              </span>
              <span className="font-extrabold text-[#1C1E24]">
                ₹{booking.estimatedTotalBill.toLocaleString('en-IN')}
              </span>
            </div>
            <div className="mt-1 flex items-center justify-between text-sm font-extrabold text-[#1BA672]">
              <span>Per-Person Bill Split</span>
              <span>₹{booking.perPersonSplit} / person</span>
            </div>

            <div className="mt-2.5 space-y-1 border-t border-gray-100 pt-2">
              {squadPoll.members.map((m) => (
                <div
                  key={m.id}
                  className="flex items-center justify-between text-[11px] text-[#4B4E5A]"
                >
                  <span>{m.name}</span>
                  <span className="font-bold text-[#1C1E24]">
                    ₹{booking.perPersonSplit}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 5-Person Poll Voting Status */}
      <div className="rounded-3xl border border-gray-200 bg-white p-4 shadow-sm">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-extrabold text-[#1C1E24]">
              Squad Votes ({votedCount}/{squadPoll.members.length})
            </h3>
            <p className="text-[11px] text-[#686B78]">
              {unlocked
                ? '3+ votes reached — Dineout search unlocked!'
                : `Need ${3 - votedCount} more vote(s) to unlock Dineout options.`}
            </p>
          </div>
          {votedCount < squadPoll.members.length && (
            <button
              type="button"
              onClick={() => handlePollAction({ action: 'simulate_all' })}
              className="rounded-xl bg-orange-50 px-2.5 py-1.5 text-[11px] font-extrabold text-[#FC8019] hover:bg-orange-100"
            >
              Simulate 5/5 Votes
            </button>
          )}
        </div>

        <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-gray-100">
          <div
            className={`h-full rounded-full transition-all ${
              unlocked ? 'bg-[#1BA672]' : 'bg-[#FC8019]'
            }`}
            style={{ width: `${(votedCount / squadPoll.members.length) * 100}%` }}
          />
        </div>

        <div className="mt-3 space-y-2">
          {squadPoll.members.map((member) => (
            <div
              key={member.id}
              className="flex items-center justify-between gap-2 rounded-2xl border border-gray-100 bg-[#FAFAFB] px-3 py-2 text-xs"
            >
              <div className="min-w-0">
                <p className="font-bold text-[#1C1E24]">{member.name}</p>
                <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-[#686B78]">
                  <select
                    value={member.cuisine}
                    onChange={(e) =>
                      handlePollAction({
                        action: 'vote',
                        memberId: member.id,
                        voted: true,
                        cuisine: e.target.value,
                      })
                    }
                    className="rounded border border-gray-200 bg-white px-1.5 py-0.5 text-[10px] font-semibold"
                  >
                    {CUISINES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                  <span>≤ ₹{member.maxBudgetPerPerson}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={() =>
                  handlePollAction({
                    action: 'vote',
                    memberId: member.id,
                    voted: !member.voted,
                  })
                }
                className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-extrabold transition ${
                  member.voted
                    ? 'bg-emerald-50 text-[#1BA672]'
                    : 'bg-gray-200 text-[#686B78]'
                }`}
              >
                {member.voted ? 'Voted' : 'Pending'}
              </button>
            </div>
          ))}
        </div>

        <button
          type="button"
          disabled={!unlocked || searching}
          onClick={handleSearchDineout}
          className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-2xl bg-[#FC8019] py-2.5 text-xs font-extrabold text-white transition hover:bg-[#E26D0C] disabled:bg-gray-200 disabled:text-gray-500"
        >
          <Sparkles className="h-4 w-4" />
          {searching
            ? 'Searching Swiggy Dineout...'
            : unlocked
            ? 'Search Dineout (3 Matching Options)'
            : 'Waiting for 3+ Votes'}
        </button>
      </div>

      {/* 3 Dineout Options */}
      {options.length > 0 && (
        <div className="space-y-2.5">
          {consensusText && (
            <p className="rounded-2xl bg-orange-50 px-3 py-2 text-[11px] font-bold text-[#1C1E24]">
              {consensusText}
            </p>
          )}

          {options.map((rest) => (
            <div
              key={rest.id}
              className="rounded-3xl border border-gray-200 bg-white p-3.5 shadow-sm"
            >
              <div className="flex gap-3">
                <FoodImage
                  src={rest.imageUrl}
                  alt={rest.name}
                  className="h-20 w-20 shrink-0 rounded-2xl"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="truncate text-sm font-extrabold text-[#1C1E24]">
                      {rest.name}
                    </h4>
                    <span className="inline-flex shrink-0 items-center gap-0.5 rounded-md bg-emerald-50 px-1.5 py-0.5 text-[10px] font-extrabold text-[#1BA672]">
                      <Star className="h-2.5 w-2.5 fill-current" /> {rest.rating}
                    </span>
                  </div>
                  <p className="text-[11px] font-semibold text-[#FC8019]">
                    {rest.cuisine} · ~₹{Math.round(rest.avgCostForTwo / 2)}/person
                  </p>
                  <p className="mt-0.5 flex items-center gap-1 truncate text-[11px] text-[#686B78]">
                    <MapPin className="h-3 w-3 shrink-0" /> {rest.area}
                  </p>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {rest.slots.map((slot) => {
                  const active =
                    selectedSlot?.restaurant.id === rest.id &&
                    selectedSlot?.slotTime === slot.time;
                  return (
                    <button
                      key={slot.time}
                      type="button"
                      onClick={() =>
                        setSelectedSlot({
                          restaurant: rest,
                          slotTime: slot.time,
                          discountText: slot.discountText,
                        })
                      }
                      className={`rounded-xl border px-2.5 py-1.5 text-left text-[11px] transition ${
                        active
                          ? 'border-[#FC8019] bg-[#FC8019] text-white'
                          : 'border-orange-200 bg-orange-50/50 text-[#1C1E24] hover:border-[#FC8019]'
                      }`}
                    >
                      <span className="block font-extrabold">{slot.time}</span>
                      <span className="block text-[10px] opacity-90">
                        {slot.discountText}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Explicit Confirmation Bar for Table Booking */}
      {selectedSlot && (
        <div className="rounded-3xl border border-[#FC8019] bg-white p-4 shadow-md">
          <p className="text-[11px] font-bold uppercase text-[#FC8019]">
            Confirm Reservation
          </p>
          <p className="mt-0.5 text-sm font-extrabold text-[#1C1E24]">
            {selectedSlot.restaurant.name} · {selectedSlot.slotTime}
          </p>
          <p className="text-xs text-[#686B78]">
            Party of {squadPoll.members.length} · {selectedSlot.discountText}
          </p>
          <button
            type="button"
            disabled={bookingLoading}
            onClick={handleConfirmBooking}
            className="mt-3 w-full rounded-2xl bg-[#1BA672] py-2.5 text-xs font-extrabold text-white hover:bg-emerald-700 disabled:opacity-60"
          >
            {bookingLoading
              ? 'Booking Table via Dineout...'
              : 'Confirm Table Booking & Calculate Split'}
          </button>
        </div>
      )}
    </div>
  );
}
