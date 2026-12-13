import { NextRequest, NextResponse } from 'next/server';
import { clearMcpAuth, getActiveMcpToken, writeMcpAuth } from '@/lib/swiggy/oauth';
import { clearMcpToolCache } from '@/lib/swiggy/mcp-transport';

export async function POST(req: NextRequest) {
  const body = (await req.json()) as { accessToken?: string; clear?: boolean };

  clearMcpToolCache();
  if (body.clear) {
    await clearMcpAuth();
    return NextResponse.json({ ok: true, hasToken: false });
  }

  if (body.accessToken && body.accessToken.trim()) {
    await writeMcpAuth({
      accessToken: body.accessToken.trim(),
      expiresAt: Date.now() + 3600 * 1000,
    });
    return NextResponse.json({ ok: true, hasToken: true });
  }

  return NextResponse.json({ ok: true, hasToken: Boolean(await getActiveMcpToken()) });
}
