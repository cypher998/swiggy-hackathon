'use client';

import { useState } from 'react';
import {
  AlertOctagon,
  CheckCircle2,
  Info,
  MapPin,
  ShieldCheck,
  Truck,
  X,
} from 'lucide-react';
import { BatchSlot, OrderLineItem } from '@/types/autopilot';
import { BudgetSummary } from '@/lib/scoring';

export interface PendingCartDraft {
  restaurantId: string;
  restaurantName: string;
  items: OrderLineItem[];
  defaultBatchSlotId?: string;
}

interface OrderConfirmSheetProps {
  draft: PendingCartDraft | null;
  batchSlots: BatchSlot[];
  dropPoint: string;
  budgetSummary: BudgetSummary;
  submitting: boolean;
  serverError: string | null;
  onClose: () => void;
  onConfirm: (payload: {
    restaurantId: string;
    restaurantName: string;
    items: OrderLineItem[];
    batchSlotId: string | null;
    paymentMode: 'COD' | 'TEST_MODE';
  }) => Promise<void>;
}

export function OrderConfirmSheet({
  draft,
  batchSlots,
  dropPoint,
  budgetSummary,
  submitting,
  serverError,
  onClose,
  onConfirm,
}: OrderConfirmSheetProps) {
  const [selectedSlotId, setSelectedSlotId] = useState<string | null>(
    draft?.defaultBatchSlotId ?? batchSlots[1]?.id ?? batchSlots[0]?.id ?? null
  );
  const [paymentMode, setPaymentMode] = useState<'COD' | 'TEST_MODE'>('COD');

  if (!draft) return null;

  const subtotal = draft.items.reduce((sum, i) => sum + i.price * i.qty, 0);
  const activeSlot = batchSlots.find((s) => s.id === selectedSlotId);
  const deliveryFee = activeSlot ? activeSlot.batchedDeliveryFee : 39;
  const deliverySaved = activeSlot ? activeSlot.savings : 0;
  const total = subtotal + deliveryFee;
  const exceedsBudget = budgetSummary.isOverLimit || total > budgetSummary.remaining;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-[2px] sm:items-center">
      <div className="max-h-[92vh] w-full max-w-[440px] overflow-y-auto rounded-t-3xl bg-white p-5 shadow-2xl sm:rounded-3xl">
        <div className="mb-3 flex items-start justify-between">
          <div>
            <span className="inline-flex items-center gap-1 rounded-full bg-orange-50 px-2.5 py-0.5 text-[11px] font-extrabold text-[#FC8019]">
              <ShieldCheck className="h-3 w-3" /> Explicit Confirmation Required
            </span>
            <h2 className="mt-1.5 text-base font-extrabold text-[#1C1E24]">
              Review & Confirm Order
            </h2>
            <p className="text-xs text-[#686B78]">{draft.restaurantName}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1.5 text-[#686B78] hover:bg-gray-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Line Items */}
        <div className="rounded-2xl border border-gray-200 bg-[#FAFAFB] p-3">
          {draft.items.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between py-1 text-xs font-semibold text-[#1C1E24]"
            >
              <span>
                {item.name} × {item.qty}
              </span>
              <span>₹{item.price * item.qty}</span>
            </div>
          ))}
          <div className="mt-2 flex items-center justify-between border-t border-gray-200 pt-2 text-xs text-[#686B78]">
            <span>Delivery fee</span>
            <span>
              {deliverySaved > 0 && (
                <span className="mr-1.5 line-through">₹39</span>
              )}
              <strong className="text-[#1BA672]">₹{deliveryFee}</strong>
            </span>
          </div>
          <div className="mt-1.5 flex items-center justify-between text-sm font-extrabold text-[#1C1E24]">
            <span>To Pay</span>
            <span>₹{total}</span>
          </div>
        </div>

        {/* Batched Drop Slot Selection (Pilot Logic) */}
        <div className="mt-4">
          <div className="mb-2 flex items-center justify-between">
            <span className="flex items-center gap-1 text-xs font-bold text-[#1C1E24]">
              <Truck className="h-3.5 w-3.5 text-[#FC8019]" /> Delivery Slot
            </span>
            <span
              title="Pilot logic (simulated): Swiggy MCP does not natively support campus drop batching."
              className="inline-flex items-center gap-1 rounded-full bg-purple-50 px-2 py-0.5 text-[10px] font-bold text-purple-800"
            >
              <Info className="h-3 w-3" /> Pilot logic (simulated)
            </span>
          </div>

          <div className="space-y-1.5">
            {batchSlots.map((slot) => {
              const selected = selectedSlotId === slot.id;
              return (
                <button
                  key={slot.id}
                  type="button"
                  onClick={() => setSelectedSlotId(slot.id)}
                  className={`flex w-full items-center justify-between rounded-2xl border px-3 py-2.5 text-left text-xs transition ${
                    selected
                      ? 'border-[#FC8019] bg-orange-50/70'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <div>
                    <p className="font-extrabold text-[#1C1E24]">{slot.label}</p>
                    <p className="text-[11px] text-[#686B78]">
                      {slot.joinedStudents}/{slot.maxStudents} hostellers joined · Cutoff{' '}
                      {slot.cutoffTime}
                    </p>
                  </div>
                  <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-extrabold text-[#1BA672]">
                    ₹{slot.batchedDeliveryFee} (Save ₹{slot.savings})
                  </span>
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => setSelectedSlotId(null)}
              className={`flex w-full items-center justify-between rounded-2xl border px-3 py-2 text-left text-xs transition ${
                selectedSlotId === null
                  ? 'border-[#1C1E24] bg-gray-100'
                  : 'border-gray-200 hover:border-gray-300'
              }`}
            >
              <span className="font-bold text-[#1C1E24]">Solo Instant Delivery</span>
              <span className="text-[11px] font-semibold text-[#686B78]">₹39 fee</span>
            </button>
          </div>
        </div>

        {/* Drop point & Payment Mode */}
        <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
          <div className="rounded-2xl border border-gray-200 p-2.5">
            <p className="flex items-center gap-1 text-[10px] font-bold uppercase text-[#686B78]">
              <MapPin className="h-3 w-3 text-[#FC8019]" /> Drop Point
            </p>
            <p className="mt-0.5 truncate font-bold text-[#1C1E24]">{dropPoint}</p>
          </div>
          <div className="rounded-2xl border border-gray-200 p-2.5">
            <p className="text-[10px] font-bold uppercase text-[#686B78]">Payment</p>
            <div className="mt-1 flex gap-1">
              {(['COD', 'TEST_MODE'] as const).map((pm) => (
                <button
                  key={pm}
                  type="button"
                  onClick={() => setPaymentMode(pm)}
                  className={`rounded-lg px-2 py-0.5 text-[10px] font-extrabold ${
                    paymentMode === pm
                      ? 'bg-[#1C1E24] text-white'
                      : 'bg-gray-100 text-[#686B78]'
                  }`}
                >
                  {pm}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Budget Guard Check */}
        <div
          className={`mt-3 rounded-2xl border p-3 text-xs ${
            exceedsBudget || serverError
              ? 'border-red-200 bg-red-50 text-red-800'
              : 'border-emerald-200 bg-emerald-50 text-emerald-900'
          }`}
        >
          {exceedsBudget || serverError ? (
            <div className="flex items-start gap-2">
              <AlertOctagon className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
              <div>
                <p className="font-extrabold">Budget Guard Hard Stop</p>
                <p className="mt-0.5 text-[11px]">
                  {serverError ??
                    `₹${total} exceeds your ₹${budgetSummary.remaining} remaining monthly budget (${budgetSummary.daysLeft} days left). Autopilot will not place this order.`}
                </p>
              </div>
            </div>
          ) : (
            <div className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#1BA672]" />
              <div>
                <p className="font-extrabold">Within Safe Budget</p>
                <p className="mt-0.5 text-[11px]">
                  Remaining after order: ₹{budgetSummary.remaining - total} for{' '}
                  {budgetSummary.daysLeft} days.
                </p>
              </div>
            </div>
          )}
        </div>

        <button
          type="button"
          disabled={submitting}
          onClick={() =>
            onConfirm({
              restaurantId: draft.restaurantId,
              restaurantName: draft.restaurantName,
              items: draft.items,
              batchSlotId: selectedSlotId,
              paymentMode,
            })
          }
          className={`mt-4 w-full rounded-2xl py-3 text-sm font-extrabold text-white transition disabled:opacity-60 ${
            exceedsBudget
              ? 'bg-red-600 hover:bg-red-700'
              : 'bg-[#FC8019] hover:bg-[#E26D0C]'
          }`}
        >
          {submitting
            ? 'Checking Budget Guard & Placing...'
            : exceedsBudget
            ? 'Test Hard Stop (Agent Will Decline)'
            : `Confirm ${activeSlot ? 'Batched' : 'Solo'} Order · ₹${total}`}
        </button>
      </div>
    </div>
  );
}
