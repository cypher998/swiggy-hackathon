import { NextRequest, NextResponse } from 'next/server';
import { updateStore } from '@/lib/store';
import { ImpactAssumptions } from '@/types/autopilot';

export async function POST(req: NextRequest) {
  const body = (await req.json()) as Partial<ImpactAssumptions>;

  const updated = await updateStore((prev) => {
    const nextAssumptions: ImpactAssumptions = {
      totalHostelStudents: Math.max(
        50,
        Number(body.totalHostelStudents ?? prev.impactAssumptions.totalHostelStudents)
      ),
      ordersPerStudentMonth: Math.max(
        1,
        Number(body.ordersPerStudentMonth ?? prev.impactAssumptions.ordersPerStudentMonth)
      ),
      skipperSharePct: Math.min(
        100,
        Math.max(1, Number(body.skipperSharePct ?? prev.impactAssumptions.skipperSharePct))
      ),
      avgOrderValue: Math.max(
        50,
        Number(body.avgOrderValue ?? prev.impactAssumptions.avgOrderValue)
      ),
      avgBatchSize: Math.max(
        1,
        Number(body.avgBatchSize ?? prev.impactAssumptions.avgBatchSize)
      ),
      soloDeliveryCost: Math.max(
        10,
        Number(body.soloDeliveryCost ?? prev.impactAssumptions.soloDeliveryCost)
      ),
      batchedDeliveryCost: Math.max(
        1,
        Number(body.batchedDeliveryCost ?? prev.impactAssumptions.batchedDeliveryCost)
      ),
    };

    return {
      ...prev,
      impactAssumptions: nextAssumptions,
    };
  });

  return NextResponse.json({ ok: true, impactAssumptions: updated.impactAssumptions });
}
