import { NextResponse } from 'next/server';
import {
  clearMcpToolCache,
  getMcpServerUrl,
  listMcpTools,
  McpServerKind,
} from '@/lib/swiggy/mcp-transport';
import { getActiveMcpToken } from '@/lib/swiggy/oauth';
import { isMockMode } from '@/lib/swiggy';
import { updateStore } from '@/lib/store';

export async function GET() {
  const start = Date.now();
  const token = await getActiveMcpToken();
  const kinds: McpServerKind[] = ['food', 'im', 'dineout'];

  clearMcpToolCache();

  const servers: Record<
    McpServerKind,
    { url: string; ok: boolean; tools: { name: string; description?: string }[]; error?: string }
  > = {
    food: { url: getMcpServerUrl('food'), ok: false, tools: [] },
    im: { url: getMcpServerUrl('im'), ok: false, tools: [] },
    dineout: { url: getMcpServerUrl('dineout'), ok: false, tools: [] },
  };

  for (const kind of kinds) {
    try {
      const tools = await listMcpTools(kind, token, true);
      servers[kind] = {
        url: getMcpServerUrl(kind),
        ok: true,
        tools: tools.map((t) => ({ name: t.name, description: t.description })),
      };
    } catch (err) {
      servers[kind] = {
        url: getMcpServerUrl(kind),
        ok: false,
        tools: [],
        error: err instanceof Error ? err.message : 'Unable to reach MCP server',
      };
    }
  }

  const totalDiscovered = kinds.reduce((sum, k) => sum + servers[k].tools.length, 0);

  await updateStore((prev) => ({
    ...prev,
    agentLogs: [
      {
        id: `log_${Date.now()}_mcplist`,
        timestamp: new Date().toISOString(),
        toolName: 'mcp_tools_list',
        source: totalDiscovered > 0 ? ('mcp' as const) : ('mock' as const),
        input: { useMock: isMockMode(), hasToken: Boolean(token) },
        outputSummary:
          totalDiscovered > 0
            ? `Discovered ${totalDiscovered} live Swiggy MCP tools across Food, Instamart & Dineout.`
            : `MCP tools/list requires OAuth token or network (${servers.food.error ?? 'offline'}); mock fallback ready.`,
        durationMs: Math.max(10, Date.now() - start),
        status: totalDiscovered > 0 ? ('ok' as const) : ('fallback' as const),
      },
      ...prev.agentLogs,
    ].slice(0, 30),
  }));

  return NextResponse.json({
    ok: true,
    useMock: isMockMode(),
    hasToken: Boolean(token),
    totalDiscovered,
    servers,
  });
}
