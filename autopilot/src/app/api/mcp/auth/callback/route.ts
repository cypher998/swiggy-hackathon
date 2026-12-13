import { NextRequest, NextResponse } from 'next/server';
import { readMcpAuth, writeMcpAuth } from '@/lib/swiggy/oauth';

export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get('code');
  const state = req.nextUrl.searchParams.get('state');
  const error = req.nextUrl.searchParams.get('error');

  if (error) {
    return NextResponse.redirect(`${req.nextUrl.origin}/?mcp_error=${encodeURIComponent(error)}`);
  }

  const saved = await readMcpAuth();
  if (!code || !saved.codeVerifier || !saved.tokenEndpoint || state !== saved.oauthState) {
    return NextResponse.redirect(`${req.nextUrl.origin}/?mcp_error=invalid_oauth_state`);
  }

  const redirectUri = `${req.nextUrl.origin}/api/mcp/auth/callback`;
  const form = new URLSearchParams({
    grant_type: 'authorization_code',
    code,
    redirect_uri: redirectUri,
    client_id: saved.clientId || '',
    code_verifier: saved.codeVerifier,
  });

  const tokenRes = await fetch(saved.tokenEndpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: form.toString(),
  });

  if (!tokenRes.ok) {
    return NextResponse.redirect(`${req.nextUrl.origin}/?mcp_error=token_exchange_failed`);
  }

  const tokenJson = (await tokenRes.json()) as {
    access_token?: string;
    refresh_token?: string;
    expires_in?: number;
  };

  if (!tokenJson.access_token) {
    return NextResponse.redirect(`${req.nextUrl.origin}/?mcp_error=missing_access_token`);
  }

  await writeMcpAuth({
    ...saved,
    accessToken: tokenJson.access_token,
    refreshToken: tokenJson.refresh_token,
    expiresAt: Date.now() + (tokenJson.expires_in ?? 3600) * 1000,
    codeVerifier: undefined,
    oauthState: undefined,
  });

  return NextResponse.redirect(`${req.nextUrl.origin}/?mcp=connected`);
}
