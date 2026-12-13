import { NextRequest, NextResponse } from 'next/server';
import { updateStore } from '@/lib/store';
import { DietaryPref, UserSegment } from '@/types/autopilot';

interface ProfilePatchBody {
  name?: string;
  segment?: UserSegment;
  monthlyBudget?: number;
  dietaryPref?: DietaryPref;
  preferredCuisines?: string[];
  campusDropPoint?: string;
  onboarded?: boolean;
}

export async function POST(req: NextRequest) {
  const body = (await req.json()) as ProfilePatchBody;

  const updated = await updateStore((prev) => {
    const nextProfile = {
      ...prev.profile,
      ...(body.name !== undefined ? { name: body.name.trim() || prev.profile.name } : {}),
      ...(body.segment !== undefined ? { segment: body.segment } : {}),
      ...(body.monthlyBudget !== undefined
        ? { monthlyBudget: Math.max(500, Number(body.monthlyBudget) || prev.profile.monthlyBudget) }
        : {}),
      ...(body.dietaryPref !== undefined ? { dietaryPref: body.dietaryPref } : {}),
      ...(body.preferredCuisines !== undefined
        ? { preferredCuisines: body.preferredCuisines }
        : {}),
      ...(body.campusDropPoint !== undefined
        ? { campusDropPoint: body.campusDropPoint.trim() || prev.profile.campusDropPoint }
        : {}),
      ...(body.onboarded !== undefined ? { onboarded: body.onboarded } : {}),
    };

    const logEntry = {
      id: `log_${Date.now()}`,
      timestamp: new Date().toISOString(),
      toolName: 'update_student_profile',
      source: 'agent' as const,
      input: {
        segment: nextProfile.segment,
        monthlyBudget: nextProfile.monthlyBudget,
        dietaryPref: nextProfile.dietaryPref,
        dropPoint: nextProfile.campusDropPoint,
      },
      outputSummary: `Adapted home screen for ${nextProfile.segment.replace('_', ' ')} at ${nextProfile.campusDropPoint} (₹${nextProfile.monthlyBudget}/mo budget).`,
      durationMs: 6,
      status: 'ok' as const,
    };

    return {
      ...prev,
      profile: nextProfile,
      agentLogs: [logEntry, ...prev.agentLogs].slice(0, 30),
    };
  });

  return NextResponse.json({ ok: true, profile: updated.profile });
}
