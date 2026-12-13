'use client';

import { CheckCircle2, Clock, FastForward, MapPin, Truck } from 'lucide-react';
import { OrderTrackingState, TrackedOrder } from '@/types/autopilot';

interface LiveTrackerCardProps {
  order: TrackedOrder;
  updating: boolean;
  onAdvanceStage: (orderId: string) => void;
}

const STEPS: { key: OrderTrackingState; label: string }[] = [
  { key: 'scheduled', label: 'Scheduled' },
  { key: 'confirmed', label: 'Confirmed' },
  { key: 'preparing', label: 'Preparing' },
  { key: 'batched_out_for_delivery', label: 'Batch En Route' },
  { key: 'delivered', label: 'Delivered' },
];

export function LiveTrackerCard({
  order,
  updating,
  onAdvanceStage,
}: LiveTrackerCardProps) {
  const currentIdx = Math.max(
    0,
    STEPS.findIndex((s) => s.key === order.status)
  );
  const isDelivered = order.status === 'delivered';

  return (
    <div className="rounded-3xl border border-orange-200 bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-extrabold text-[#1BA672]">
              <Truck className="h-3 w-3" /> Live Tracker
            </span>
            <span className="font-mono text-[10px] font-bold text-[#686B78]">
              {order.id} · {order.source.toUpperCase()}
            </span>
          </div>
          <h3 className="mt-1 text-sm font-extrabold text-[#1C1E24]">
            {order.restaurantName}
          </h3>
          <p className="text-[11px] text-[#686B78]">
            {order.items.map((i) => `${i.name} ×${i.qty}`).join(', ')} · ₹{order.total} (
            {order.paymentMode})
          </p>
        </div>

        {order.deliverySaved > 0 && (
          <span className="shrink-0 rounded-full bg-purple-50 px-2.5 py-1 text-[10px] font-extrabold text-purple-800">
            Saved ₹{order.deliverySaved}
          </span>
        )}
      </div>

      {/* Progress Bar & Steps */}
      <div className="mt-3.5">
        <div className="grid grid-cols-5 gap-1">
          {STEPS.map((step, idx) => {
            const done = idx <= currentIdx;
            return (
              <div key={step.key} className="flex flex-col items-center text-center">
                <div
                  className={`h-1.5 w-full rounded-full transition-all ${
                    done ? 'bg-[#1BA672]' : 'bg-gray-200'
                  }`}
                />
                <span
                  className={`mt-1.5 text-[9px] font-bold leading-tight ${
                    done ? 'text-[#1C1E24]' : 'text-[#9CA3AF]'
                  }`}
                >
                  {step.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="mt-3 flex items-center justify-between rounded-2xl bg-[#FAFAFB] px-3 py-2 text-[11px]">
        <div className="flex items-center gap-1.5 font-semibold text-[#1C1E24]">
          {isDelivered ? (
            <CheckCircle2 className="h-3.5 w-3.5 text-[#1BA672]" />
          ) : (
            <Clock className="h-3.5 w-3.5 text-[#FC8019]" />
          )}
          <span className="truncate">
            {isDelivered ? (
              `Delivered to ${order.dropPoint}`
            ) : (
              <>
                <MapPin className="mr-0.5 inline h-3 w-3 text-[#FC8019]" />
                {order.etaText}
              </>
            )}
          </span>
        </div>

        {!isDelivered && (
          <button
            type="button"
            disabled={updating}
            onClick={() => onAdvanceStage(order.id)}
            className="ml-2 inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#1C1E24] px-2.5 py-1 text-[10px] font-extrabold text-white hover:bg-black disabled:opacity-50"
          >
            <FastForward className="h-3 w-3" /> Next Stage
          </button>
        )}
      </div>
    </div>
  );
}
