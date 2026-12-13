'use client';

import { useState } from 'react';
import {
  Activity,
  Cpu,
  Database,
  ExternalLink,
  KeyRound,
  PlugZap,
  RefreshCw,
  ShieldAlert,
  Terminal,
} from 'lucide-react';
import { AgentToolLog, PersonaPreset } from '@/types/autopilot';

interface McpToolsReport {
  totalDiscovered: number;
  hasToken: boolean;
  servers: Record<
    'food' | 'im' | 'dineout',
    { url: string; ok: boolean; tools: { name: string }[]; error?: string }
  >;
}

interface AgentDrawerProps {
  mode: 'mock' | 'mcp';
  hasMcpToken: boolean;
  mcpFallbackReason: string | null;
  activePersonaId: string;
  personas: PersonaPreset[];
  logs: AgentToolLog[];
  switchingPersona: boolean;
  onSelectPersona: (personaId: string) => void;
  onOpenOnboarding: () => void;
  onRefreshState: () => Promise<void>;
}

const SOURCE_STYLE: Record<AgentToolLog['source'], string> = {
  mock: 'bg-amber-50 text-amber-800 border-amber-200',
  mcp: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  agent: 'bg-orange-50 text-[#FC8019] border-orange-200',
  pilot: 'bg-purple-50 text-purple-800 border-purple-200',
};

export function AgentDrawer({
  mode,
  hasMcpToken,
  mcpFallbackReason,
  activePersonaId,
  personas,
  logs,
  switchingPersona,
  onSelectPersona,
  onOpenOnboarding,
  onRefreshState,
}: AgentDrawerProps) {
  const [inspecting, setInspecting] = useState(false);
  const [toolsReport, setToolsReport] = useState<McpToolsReport | null>(null);
  const [tokenInput, setTokenInput] = useState('');
  const [showTokenBox, setShowTokenBox] = useState(false);

  const handleInspectTools = async () => {
    setInspecting(true);
    try {
      const res = await fetch('/api/mcp/tools');
      const json = (await res.json()) as McpToolsReport;
      setToolsReport(json);
      await onRefreshState();
    } finally {
      setInspecting(false);
    }
  };

  const handleSaveToken = async (e: React.FormEvent) => {
    e.preventDefault();
    await fetch('/api/mcp/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ accessToken: tokenInput }),
    });
    setTokenInput('');
    setShowTokenBox(false);
    await onRefreshState();
  };

  return (
    <aside className="flex flex-col gap-4">
      <div className="rounded-3xl border border-gray-200 bg-white p-4 shadow-sm">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Cpu className="h-4 w-4 text-[#FC8019]" />
            <h2 className="text-sm font-extrabold text-[#1C1E24]">Demo Controls</h2>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
              mode === 'mcp'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                : 'border-amber-200 bg-amber-50 text-amber-800'
            }`}
          >
            <Database className="h-3 w-3" />
            {mode === 'mcp' ? 'MCP Mode (USE_MOCK=false)' : 'Mock Mode (USE_MOCK=true)'}
          </span>
        </div>

        <p className="mt-1.5 text-xs text-[#686B78]">
          Switch seeded personas to test segment adaptation, Day 22 low-budget guardrails,
          and offline mock data.
        </p>

        <div className="mt-3 space-y-1.5">
          {personas.map((persona) => {
            const active = persona.id === activePersonaId;
            return (
              <button
                key={persona.id}
                type="button"
                disabled={switchingPersona}
                onClick={() => onSelectPersona(persona.id)}
                className={`w-full rounded-2xl border p-2.5 text-left transition ${
                  active
                    ? 'border-[#FC8019] bg-orange-50/70'
                    : 'border-gray-200 bg-white hover:border-gray-300'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#1C1E24]">{persona.label}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      active
                        ? 'bg-[#FC8019] text-white'
                        : 'bg-gray-100 text-[#686B78]'
                    }`}
                  >
                    {persona.badge}
                  </span>
                </div>
                <p className="mt-0.5 text-[11px] text-[#686B78]">{persona.description}</p>
              </button>
            );
          })}
        </div>

        <div className="mt-3 flex gap-2">
          <button
            type="button"
            onClick={onOpenOnboarding}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-gray-200 bg-gray-50 px-3 py-2 text-xs font-bold text-[#1C1E24] hover:bg-gray-100"
          >
            Edit Onboarding / Segment
          </button>
          <button
            type="button"
            disabled={switchingPersona}
            onClick={() => onSelectPersona(activePersonaId)}
            title="Reset current persona seed data"
            className="flex items-center justify-center gap-1 rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-bold text-[#686B78] hover:bg-gray-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${switchingPersona ? 'animate-spin' : ''}`} />
            Reset
          </button>
        </div>
      </div>

      {/* Swiggy MCP OAuth & tools/list Inspector */}
      <div className="rounded-3xl border border-gray-200 bg-white p-4 shadow-sm">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <PlugZap className="h-4 w-4 text-[#FC8019]" />
            <h2 className="text-sm font-extrabold text-[#1C1E24]">Swiggy MCP Inspector</h2>
          </div>
          <span
            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
              hasMcpToken
                ? 'bg-emerald-50 text-[#1BA672]'
                : 'bg-gray-100 text-[#686B78]'
            }`}
          >
            {hasMcpToken ? 'OAuth Token Loaded' : 'No OAuth Token'}
          </span>
        </div>

        {mcpFallbackReason && (
          <p className="mt-2 rounded-xl bg-amber-50 px-2.5 py-1.5 text-[11px] font-medium text-amber-900">
            Graceful fallback active: {mcpFallbackReason}
          </p>
        )}

        <div className="mt-2.5 flex flex-wrap gap-1.5">
          <button
            type="button"
            disabled={inspecting}
            onClick={handleInspectTools}
            className="inline-flex items-center gap-1 rounded-xl bg-[#1C1E24] px-3 py-1.5 text-[11px] font-bold text-white hover:bg-black disabled:opacity-60"
          >
            {inspecting ? 'Running tools/list...' : 'Run tools/list'}
          </button>
          <a
            href="/api/mcp/auth/start"
            className="inline-flex items-center gap-1 rounded-xl border border-orange-200 bg-orange-50 px-3 py-1.5 text-[11px] font-bold text-[#FC8019] hover:bg-orange-100"
          >
            Swiggy OAuth PKCE <ExternalLink className="h-3 w-3" />
          </a>
          <button
            type="button"
            onClick={() => setShowTokenBox((v) => !v)}
            className="inline-flex items-center gap-1 rounded-xl border border-gray-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-[#686B78]"
          >
            <KeyRound className="h-3 w-3" /> Token
          </button>
        </div>

        {showTokenBox && (
          <form onSubmit={handleSaveToken} className="mt-2.5 flex gap-1.5">
            <input
              type="password"
              value={tokenInput}
              onChange={(e) => setTokenInput(e.target.value)}
              placeholder="Paste Swiggy MCP Bearer token"
              className="flex-1 rounded-xl border border-gray-200 px-2.5 py-1.5 text-xs focus:border-[#FC8019] focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-xl bg-[#FC8019] px-3 py-1.5 text-xs font-bold text-white"
            >
              Save
            </button>
          </form>
        )}

        {toolsReport && (
          <div className="mt-2.5 space-y-1.5 rounded-2xl bg-[#FAFAFB] p-2.5 text-[11px]">
            {(['food', 'im', 'dineout'] as const).map((k) => {
              const s = toolsReport.servers[k];
              return (
                <div key={k} className="flex items-start justify-between gap-2">
                  <span className="font-mono font-bold uppercase text-[#1C1E24]">
                    {k}
                  </span>
                  {s.ok ? (
                    <span className="text-right font-semibold text-[#1BA672]">
                      {s.tools.length} tools ({s.tools.slice(0, 3).map((t) => t.name).join(', ')}
                      {s.tools.length > 3 ? '…' : ''})
                    </span>
                  ) : (
                    <span className="text-right text-[#686B78]">
                      {s.error}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* What the agent did */}
      <div className="rounded-3xl border border-gray-200 bg-white p-4 shadow-sm">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Terminal className="h-4 w-4 text-[#FC8019]" />
            <h2 className="text-sm font-extrabold text-[#1C1E24]">
              What the agent did
            </h2>
          </div>
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#686B78]">
            <Activity className="h-3 w-3 text-[#1BA672]" /> {logs.length} calls
          </span>
        </div>

        <div className="max-h-[340px] space-y-2.5 overflow-y-auto pr-1">
          {logs.length === 0 ? (
            <p className="rounded-xl bg-gray-50 p-3 text-xs text-[#686B78]">
              Interact with Mess Backup, Budget Guard, or Profile Setup to watch live tool
              calls.
            </p>
          ) : (
            logs.map((log) => (
              <div
                key={log.id}
                className="rounded-2xl border border-gray-100 bg-[#FAFAFB] p-2.5 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <code className="font-mono text-[11px] font-bold text-[#1C1E24]">
                    {log.toolName}()
                  </code>
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase ${
                        SOURCE_STYLE[log.source]
                      }`}
                    >
                      {log.source}
                    </span>
                    {log.status === 'blocked' && (
                      <ShieldAlert className="h-3.5 w-3.5 text-red-600" />
                    )}
                  </div>
                </div>
                <p className="mt-1 text-[11px] leading-relaxed text-[#4B4E5A]">
                  {log.outputSummary}
                </p>
                <div className="mt-1.5 flex items-center justify-between text-[10px] text-[#8E929F]">
                  <span className="truncate font-mono">
                    {JSON.stringify(log.input)}
                  </span>
                  <span className="shrink-0 pl-2">{log.durationMs}ms</span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </aside>
  );
}
