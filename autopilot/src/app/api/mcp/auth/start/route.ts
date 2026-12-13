import { NextRequest, NextResponse } from 'next/server';
import {
  discoverSwiggyOAuth,
  generatePkcePair,
  registerDynamicClient,
  writeMcpAuth,
} from '@/lib/swiggy/oauth';

export async function GET(req: NextRequest) {
  const origin = req.nextUrl.origin;
  const redirectUri = `${origin}/api/mcp/auth/callback`;

  try {
    const metadata = await discoverSwiggyOAuth('https://mcp.swiggy.com/food');
    let clientId = process.env.SWIGGY_MCP_CLIENT_ID?.trim();

    if (!clientId && metadata.registration_endpoint) {
      clientId = await registerDynamicClient(metadata.registration_endpoint, redirectUri);
    }
    if (!clientId) {
      return NextResponse.json(
        {
          error:
            'No SWIGGY_MCP_CLIENT_ID configured and dynamic client registration was unavailable.',
        },
        { status: 400 }
      );
    }

    const { verifier, challenge, state } = generatePkcePair();
    await writeMcpAuth({
      clientId,
      codeVerifier: verifier,
      oauthState: state,
      authorizationEndpoint: metadata.authorization_endpoint,
      tokenEndpoint: metadata.token_endpoint,
    });

    const authUrl = new URL(metadata.authorization_endpoint);
    authUrl.searchParams.set('response_type', 'code');
    authUrl.searchParams.set('client_id', clientId);
    authUrl.searchParams.set('redirect_uri', redirectUri);
    authUrl.searchParams.set('code_challenge', challenge);
    authUrl.searchParams.set('code_challenge_method', 'S256');
    authUrl.searchParams.set('state', state);

    return NextResponse.redirect(authUrl.toString());
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : 'Unable to initiate Swiggy OAuth 2.1 PKCE flow.',
      },
      { status: 502 }
    );
  }
}
