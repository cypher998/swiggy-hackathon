export type McpServerKind = 'food' | 'im' | 'dineout';

export interface McpToolDefinition {
  name: string;
  description?: string;
  inputSchema?: {
    type?: string;
    properties?: Record<string, { type?: string; description?: string }>;
    required?: string[];
  };
}

export interface JsonRpcResponse<T = unknown> {
  jsonrpc: '2.0';
  id: number | string | null;
  result?: T;
  error?: {
    code: number;
    message: string;
    data?: unknown;
  };
}

const DEFAULT_URLS: Record<McpServerKind, string> = {
  food: process.env.SWIGGY_MCP_FOOD_URL || 'https://mcp.swiggy.com/food',
  im: process.env.SWIGGY_MCP_IM_URL || 'https://mcp.swiggy.com/im',
  dineout: process.env.SWIGGY_MCP_DINEOUT_URL || 'https://mcp.swiggy.com/dineout',
};

const sessionIds = new Map<string, string>();
const toolsCache = new Map<McpServerKind, McpToolDefinition[]>();

export function getMcpServerUrl(kind: McpServerKind): string {
  return DEFAULT_URLS[kind];
}

function parseStreamableHttpPayload<T>(rawText: string, contentType: string): JsonRpcResponse<T> {
  if (contentType.includes('text/event-stream')) {
    const dataLines = rawText
      .split(/\r?\n/)
      .filter((line) => line.startsWith('data:'))
      .map((line) => line.slice(5).trim())
      .filter(Boolean);

    for (let i = dataLines.length - 1; i >= 0; i--) {
      try {
        const parsed = JSON.parse(dataLines[i]) as JsonRpcResponse<T>;
        if (parsed && (parsed.result !== undefined || parsed.error !== undefined)) {
          return parsed;
        }
      } catch {
        // continue scanning SSE frames
      }
    }
    throw new Error('No valid JSON-RPC payload found in MCP SSE stream');
  }

  return JSON.parse(rawText) as JsonRpcResponse<T>;
}

async function sendJsonRpc<T>(
  url: string,
  method: string,
  params: Record<string, unknown>,
  accessToken?: string,
  sessionId?: string
): Promise<{ data: JsonRpcResponse<T>; sessionId?: string }> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Accept: 'application/json, text/event-stream',
  };
  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`;
  }
  if (sessionId) {
    headers['Mcp-Session-Id'] = sessionId;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers,
      signal: controller.signal,
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: Date.now(),
        method,
        params,
      }),
    });

    if (res.status === 401 || res.status === 403) {
      throw new Error(`Swiggy MCP OAuth unauthorized (${res.status})`);
    }
    if (!res.ok) {
      throw new Error(`Swiggy MCP HTTP ${res.status}`);
    }

    const nextSessionId = res.headers.get('mcp-session-id') ?? sessionId;
    const contentType = res.headers.get('content-type') || 'application/json';
    const rawText = await res.text();
    const parsed = parseStreamableHttpPayload<T>(rawText, contentType);

    if (parsed.error) {
      throw new Error(`MCP error ${parsed.error.code}: ${parsed.error.message}`);
    }

    return { data: parsed, sessionId: nextSessionId };
  } finally {
    clearTimeout(timer);
  }
}

export async function ensureMcpSession(
  kind: McpServerKind,
  accessToken?: string
): Promise<string | undefined> {
  const url = getMcpServerUrl(kind);
  const existing = sessionIds.get(url);
  if (existing) return existing;

  const init = await sendJsonRpc(
    url,
    'initialize',
    {
      protocolVersion: '2025-03-26',
      capabilities: {},
      clientInfo: { name: 'swiggy-autopilot', version: '0.1.0' },
    },
    accessToken
  );

  if (init.sessionId) {
    sessionIds.set(url, init.sessionId);
  }
  return init.sessionId;
}

export async function listMcpTools(
  kind: McpServerKind,
  accessToken?: string,
  forceRefresh = false
): Promise<McpToolDefinition[]> {
  if (!forceRefresh && toolsCache.has(kind)) {
    return toolsCache.get(kind)!;
  }

  const url = getMcpServerUrl(kind);
  const sid = await ensureMcpSession(kind, accessToken);
  const res = await sendJsonRpc<{ tools?: McpToolDefinition[] }>(
    url,
    'tools/list',
    {},
    accessToken,
    sid
  );

  const tools = res.data.result?.tools ?? [];
  toolsCache.set(kind, tools);
  return tools;
}

export async function callMcpTool<T = unknown>(
  kind: McpServerKind,
  toolName: string,
  args: Record<string, unknown>,
  accessToken?: string
): Promise<T> {
  const url = getMcpServerUrl(kind);
  const sid = await ensureMcpSession(kind, accessToken);
  const res = await sendJsonRpc<{
    content?: Array<{ type: string; text?: string }>;
    structuredContent?: T;
    isError?: boolean;
  }>(
    url,
    'tools/call',
    {
      name: toolName,
      arguments: args,
    },
    accessToken,
    sid
  );

  const result = res.data.result;
  if (result?.isError) {
    const errText = result.content?.map((c) => c.text).join(' ') || 'MCP tool error';
    throw new Error(errText);
  }

  if (result?.structuredContent !== undefined) {
    return result.structuredContent;
  }

  const textPayload = result?.content?.find((c) => c.type === 'text')?.text;
  if (textPayload) {
    try {
      return JSON.parse(textPayload) as T;
    } catch {
      return textPayload as unknown as T;
    }
  }

  return result as unknown as T;
}

export function clearMcpToolCache(): void {
  toolsCache.clear();
  sessionIds.clear();
}
