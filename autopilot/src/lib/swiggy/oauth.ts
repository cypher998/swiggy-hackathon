import crypto from 'crypto';
import { promises as fs } from 'fs';
import path from 'path';

const AUTH_FILE = path.join(process.cwd(), 'data', 'mcp-auth.json');

export interface McpAuthState {
  accessToken?: string;
  refreshToken?: string;
  expiresAt?: number;
  clientId?: string;
  codeVerifier?: string;
  oauthState?: string;
  tokenEndpoint?: string;
  authorizationEndpoint?: string;
}

export interface OAuthServerMetadata {
  authorization_endpoint: string;
  token_endpoint: string;
  registration_endpoint?: string;
}

export async function readMcpAuth(): Promise<McpAuthState> {
  try {
    const raw = await fs.readFile(AUTH_FILE, 'utf8');
    return JSON.parse(raw) as McpAuthState;
  } catch {
    return {};
  }
}

export async function writeMcpAuth(state: McpAuthState): Promise<void> {
  await fs.mkdir(path.dirname(AUTH_FILE), { recursive: true });
  await fs.writeFile(AUTH_FILE, JSON.stringify(state, null, 2), 'utf8');
}

export async function clearMcpAuth(): Promise<void> {
  await writeMcpAuth({});
}

export async function getActiveMcpToken(): Promise<string | undefined> {
  const envToken = process.env.SWIGGY_MCP_ACCESS_TOKEN?.trim();
  if (envToken) return envToken;

  const auth = await readMcpAuth();
  if (!auth.accessToken) return undefined;
  if (auth.expiresAt && Date.now() > auth.expiresAt - 30_000) {
    return undefined;
  }
  return auth.accessToken;
}

export function generatePkcePair(): { verifier: string; challenge: string; state: string } {
  const verifier = crypto.randomBytes(32).toString('base64url');
  const challenge = crypto.createHash('sha256').update(verifier).digest('base64url');
  const state = crypto.randomBytes(16).toString('hex');
  return { verifier, challenge, state };
}

export async function discoverSwiggyOAuth(
  resourceUrl = 'https://mcp.swiggy.com/food'
): Promise<OAuthServerMetadata> {
  const origin = new URL(resourceUrl).origin;

  // 1. Try RFC 9728 Protected Resource Metadata first
  let authServerOrigin = origin;
  try {
    const prmRes = await fetch(`${origin}/.well-known/oauth-protected-resource`);
    if (prmRes.ok) {
      const prm = (await prmRes.json()) as { authorization_servers?: string[] };
      if (prm.authorization_servers?.[0]) {
        authServerOrigin = prm.authorization_servers[0].replace(/\/$/, '');
      }
    }
  } catch {
    // Fall back to origin authorization server metadata
  }

  // 2. Fetch RFC 8414 Authorization Server Metadata
  const asRes = await fetch(`${authServerOrigin}/.well-known/oauth-authorization-server`);
  if (!asRes.ok) {
    throw new Error(`OAuth metadata discovery failed (${asRes.status})`);
  }

  const metadata = (await asRes.json()) as OAuthServerMetadata;
  if (!metadata.authorization_endpoint || !metadata.token_endpoint) {
    throw new Error('Incomplete Swiggy OAuth metadata');
  }
  return metadata;
}

export async function registerDynamicClient(
  registrationEndpoint: string,
  redirectUri: string
): Promise<string> {
  const res = await fetch(registrationEndpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      client_name: 'Swiggy Autopilot (Food for Thought 2.0)',
      redirect_uris: [redirectUri],
      grant_types: ['authorization_code', 'refresh_token'],
      response_types: ['code'],
      token_endpoint_auth_method: 'none',
    }),
  });

  if (!res.ok) {
    throw new Error(`Dynamic client registration failed (${res.status})`);
  }

  const data = (await res.json()) as { client_id?: string };
  if (!data.client_id) throw new Error('Missing client_id from registration response');
  return data.client_id;
}
