'use client';

import { useState } from 'react';
import { BarChart3, Info, RotateCcw, TrendingUp } from 'lucide-react';
import { ImpactAssumptions } from '@/types/autopilot';

interface ImpactViewProps {
  assumptions: ImpactAssumptions;
  onSaveAssumptions: (next: ImpactAssumptions) => Promise<void>;
}

const DEFAULT_SURVEY_INPUTS: ImpactAssumptions = {
  totalHostelStudents: 1200,
  ordersPerStudentMonth: 6,
  skipperSharePct: 35,
  avgOrderValue: 185,
  avgBatchSize: 4,
  soloDeliveryCost: 39,
  batchedDeliveryCost: 9,
};

export function ImpactView({ assumptions, onSaveAssumptions }: ImpactViewProps) {
  const [form, setForm] = useState<ImpactAssumptions>(assumptions);
  const [saving, setSaving] = useState(false);

  const updateField = (key: keyof ImpactAssumptions, val: number) => {
    const safeVal = Number.isFinite(val) ? val : 0;
    const next = { ...form, [key]: safeVal };
    setForm(next);
  };

  const handlePersist = async (next: ImpactAssumptions) => {
    setSaving(true);
    try {
      await onSaveAssumptions(next);
    } finally {
      setSaving(false);
    }
  };

  // Transparent unit-economics calculations (labeled Assumption)
  const activeSkippers = Math.round(
    (form.totalHostelStudents * form.skipperSharePct) / 100
  );
  const baselineMonthlyOrders = Math.round(
    form.totalHostelStudents * (form.ordersPerStudentMonth * 0.65)
  );
  // Skippers convert bad mess meals into ~2.5 incremental batched orders/month
  const estimatedOrdersUplift = Math.round(
    activeSkippers * Math.max(1, form.ordersPerStudentMonth * 0.45)
  );
  const upliftPct =
    baselineMonthlyOrders > 0
      ? Math.round((estimatedOrdersUplift / baselineMonthlyOrders) * 100)
      : 0;
  const incrementalGmv = estimatedOrdersUplift * form.avgOrderValue;
  const deliverySavedPerOrder = Math.max(
    0,
    form.soloDeliveryCost - form.batchedDeliveryCost
  );
  const breakEvenBatchSize = Math.max(
    1,
    Math.ceil(form.soloDeliveryCost / Math.max(1, form.batchedDeliveryCost))
  );
  const monthlyDeliverySavings = estimatedOrdersUplift * deliverySavedPerOrder;

  const fields: {
    key: keyof ImpactAssumptions;
    label: string;
    unit: string;
    step?: number;
  }[] = [
    { key: 'totalHostelStudents', label: 'Hostel students on campus', unit: 'students', step: 50 },
    { key: 'ordersPerStudentMonth', label: 'Orders / student / month', unit: 'orders', step: 1 },
    { key: 'skipperSharePct', label: 'Share of mess skippers', unit: '%', step: 5 },
    { key: 'avgOrderValue', label: 'Average order value (AOV)', unit: '₹', step: 5 },
    { key: 'avgBatchSize', label: 'Assumed batch size', unit: 'orders/drop', step: 1 },
    { key: 'soloDeliveryCost', label: 'Solo delivery cost / order', unit: '₹', step: 1 },
    { key: 'batchedDeliveryCost', label: 'Batched delivery fee / order', unit: '₹', step: 1 },
  ];

  return (
    <div className="space-y-4 pb-6">
      {/* Header */}
      <div className="rounded-3xl border border-gray-200 bg-white p-4 shadow-sm">
        <div className="flex items-start justify-between gap-2">
          <div>
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[10px] font-extrabold uppercase text-amber-800">
              <BarChart3 className="h-3 w-3" /> Business Case Simulator · Assumption Only
            </span>
            <h2 className="mt-1.5 text-base font-extrabold text-[#1C1E24]">
              Campus Pilot Economics
            </h2>
            <p className="mt-0.5 text-xs text-[#686B78]">
              Prefilled with <code className="font-mono">[survey inputs]</code>{' '}
              placeholders. All figures below are modeled assumptions, not Swiggy
              market data.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setForm(DEFAULT_SURVEY_INPUTS);
              handlePersist(DEFAULT_SURVEY_INPUTS);
            }}
            title="Reset to default survey placeholders"
            className="rounded-xl border border-gray-200 p-2 text-[#686B78] hover:bg-gray-50"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Live Outputs */}
      <div className="grid grid-cols-1 gap-2.5">
        <div className="rounded-3xl bg-gradient-to-br from-[#1C1E24] to-[#2B2F3A] p-4 text-white shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-extrabold uppercase tracking-wide text-orange-300">
              Assumption · Estimated Orders Uplift
            </span>
            <TrendingUp className="h-4 w-4 text-[#FC8019]" />
          </div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="text-2xl font-extrabold">
              +{estimatedOrdersUplift.toLocaleString('en-IN')} orders/mo
            </span>
            <span className="rounded-full bg-[#FC8019] px-2 py-0.5 text-[10px] font-extrabold">
              +{upliftPct}% uplift
            </span>
          </div>
          <p className="mt-1 text-[11px] text-gray-300">
            Incremental GMV (assumption): ₹{incrementalGmv.toLocaleString('en-IN')}/mo
            across {activeSkippers.toLocaleString('en-IN')} active mess-skippers.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div className="rounded-3xl border border-emerald-200 bg-emerald-50/70 p-3.5">
            <p className="text-[10px] font-extrabold uppercase text-[#1BA672]">
              Assumption · Saved / Order
            </p>
            <p className="mt-1 text-xl font-extrabold text-[#1C1E24]">
              ₹{deliverySavedPerOrder}
            </p>
            <p className="mt-0.5 text-[11px] text-[#4B4E5A]">
              ₹{monthlyDeliverySavings.toLocaleString('en-IN')}/mo total saved
            </p>
          </div>

          <div className="rounded-3xl border border-orange-200 bg-orange-50/70 p-3.5">
            <p className="text-[10px] font-extrabold uppercase text-[#FC8019]">
              Assumption · Break-Even
            </p>
            <p className="mt-1 text-xl font-extrabold text-[#1C1E24]">
              {breakEvenBatchSize} orders/drop
            </p>
            <p className="mt-0.5 text-[11px] text-[#4B4E5A]">
              At {form.avgBatchSize} avg batch:{' '}
              {form.avgBatchSize >= breakEvenBatchSize ? 'Unit positive' : 'Needs subsidy'}
            </p>
          </div>
        </div>
      </div>

      {/* Editable [survey inputs] */}
      <div className="rounded-3xl border border-gray-200 bg-white p-4 shadow-sm">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-xs font-extrabold uppercase tracking-wide text-[#1C1E24]">
            Editable [survey inputs] (Assumptions)
          </h3>
          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#686B78]">
            <Info className="h-3 w-3 text-[#FC8019]" /> Live recalculation
          </span>
        </div>

        <div className="space-y-2.5">
          {fields.map((f) => (
            <div
              key={f.key}
              className="flex items-center justify-between gap-3 rounded-2xl border border-gray-100 bg-[#FAFAFB] px-3 py-2"
            >
              <div className="min-w-0">
                <label
                  htmlFor={`impact-${f.key}`}
                  className="block text-xs font-bold text-[#1C1E24]"
                >
                  {f.label}
                </label>
                <span className="text-[10px] font-semibold text-[#686B78]">
                  Assumption ({f.unit})
                </span>
              </div>
              <input
                id={`impact-${f.key}`}
                type="number"
                min={1}
                step={f.step ?? 1}
                value={form[f.key]}
                onChange={(e) => updateField(f.key, Number(e.target.value))}
                className="w-24 rounded-xl border border-gray-200 bg-white px-2.5 py-1.5 text-right text-xs font-extrabold text-[#1C1E24] focus:border-[#FC8019] focus:outline-none"
              />
            </div>
          ))}
        </div>

        <button
          type="button"
          disabled={saving}
          onClick={() => handlePersist(form)}
          className="mt-3 w-full rounded-2xl bg-[#1C1E24] py-2.5 text-xs font-extrabold text-white hover:bg-black disabled:opacity-60"
        >
          {saving ? 'Saving Assumptions...' : 'Save Survey Assumptions'}
        </button>
      </div>
    </div>
  );
}
