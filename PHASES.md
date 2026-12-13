# Autopilot — Build Phases & Acceptance Checklist

**Project:** Autopilot (Swiggy Food for Thought 2.0)  
**Location:** `autopilot/` (leaves existing `client/` and `server/` untouched; reuses `server/demo.json` catalog & `client/src/Images/` assets)  
**Stack:** Next.js (App Router) + TypeScript + Tailwind CSS + JSON file persistence + Claude API (with offline fallback) + Swiggy MCP (`USE_MOCK=true|false`)

> **Competition Rule:** Do **not** publish publicly or push to a public repository without Swiggy's approval.

---

## Phase 1: Project Scaffold, UI Shell, Mock `SwiggyClient` & Seed Data
- **Status:** Done (`npm run build` & live route probe passed)
- **Deliverables:**
  - Next.js App Router + TypeScript + Tailwind CSS setup in `autopilot/`
  - Local JSON file store (`autopilot/data/store.json` auto-seeded from `src/lib/seed.ts`)
  - `SwiggyClient` interface (`src/lib/swiggy/client.ts`) + `MockSwiggyClient` (`src/lib/swiggy/mock.ts`) backed by Swiggy food catalog items from `server/demo.json`
  - Simulated Campus Batch Drop module (`src/lib/pilot/batching.ts`) clearly labeled as **Pilot logic (simulated)**
  - Seed data:
    - `aarav_day18` (Default): Hostel with mess paid, ₹4,000/month budget, ₹1,650 remaining, Day 18 of 30
    - `riya_day22`: Hostel with mess paid, ₹4,000/month budget, ₹450 remaining, Day 22 of 30
    - `kabir_day5`: Day scholar, ₹3,500/month budget, ₹3,400 remaining, Day 5 of 30
    - `neha_nomess`: Hostel without mess, ₹6,000/month budget, ₹3,600 remaining, Day 12 of 30
    - 7-day sample hostel mess menu + 5-person squad seed
  - Feature A (Onboarding & Profile): Segment choice (*Hostel with mess paid* / *Hostel without mess* / *Day scholar*), monthly budget, dietary preference, campus drop point — persisted and dynamically adapting the Home screen
  - Swiggy-inspired mobile-first UI shell + desktop demo control & agent drawer frame
- **Verification:** App boots locally on `http://localhost:3000`, onboarding/profile edits persist across reload, segment toggle dynamically adapts the Home screen, persona switcher works.

---

## Phase 2: Hero Journey End-to-End on Mock (Mess Backup + Budget Guard + Agent Brain)
- **Status:** Done (`npm run build` & end-to-end Mess Backup, Batch Order, Tracker, and Hard Stop API tests passed)
- **Deliverables:**
  - Claude API orchestrator with tool use (`parse_mess_menu`, `check_budget`, `search_food`, `search_instamart`, `build_cart`, `schedule_batch`) + deterministic offline fallback when `ANTHROPIC_API_KEY` is absent
  - "What the agent did" drawer showing every tool call, parameters, source (`mock`/`mcp`/`agent`), and outcome
  - Feature B (Mess Backup):
    - Upload weekly mess menu (text or photo via Claude Vision) → structured JSON (`day`, `meal`, `dishes`)
    - One-tap dish rating (`like` / `skip`)
    - Explainable skip-probability scoring rule + "Bad Mess Day" alert
    - 2–3 within-budget Swiggy suggestions matched to preferences
    - Explicit user confirmation → simulated batched campus drop slot (1:15 PM / 8:30 PM, labeled **"Pilot logic (simulated)"**) → live order tracker
  - Feature C (Budget Guard):
    - Budget used, days left, daily safe-spend, month-end warning
    - Cheaper Food + Instamart combos
    - Hard stop when order exceeds remaining budget (agent declines and explains why)
- **Verification:** Upload/parse sample menu → rate dishes → see Bad Mess Day alert → confirm batched order → watch live tracker; test Day 22 vs Day 5 personas and hard-stop refusal.

---

## Phase 3: Real Swiggy MCP Connection
- **Status:** Done (`npm run build`, `tools/list` inspector, OAuth PKCE endpoints, and `USE_MOCK=false` fallback verified)
- **Deliverables:**
  - Streamable HTTP + JSON-RPC 2.0 + OAuth 2.1 with PKCE client for `food`, `im`, and `dineout`
  - `tools/list` discovery endpoint + UI connection status
  - `RealSwiggyClient` implementing `SwiggyClient` adapted to real tool schemas
  - `USE_MOCK=false` switch with explicit user confirmation before any order/booking and automatic fallback to mock on OAuth/network errors
- **Verification:** `tools/list` inspection works when OAuth token is provided; `USE_MOCK=false` invokes real MCP calls and falls back gracefully when unauthenticated or offline.

---

## Phase 4: Squad Dineout
- **Status:** Done (`npm run build` & 5-person poll -> Dineout 3 options -> confirmed booking -> per-person split verified)
- **Deliverables:**
  - Feature D (Squad Dineout): group creation, shareable poll link (cuisine, budget, date), unlock Dineout search at 3+ votes (5-person squad), 3 matching options, explicit table slot booking, and per-person bill split
- **Verification:** 5-person poll → 3 Dineout options → confirmed slot booking → per-person bill split.

---

## Phase 5: Business Impact Panel
- **Status:** Done (`npm run build` & `/api/impact` live assumption persistence verified)
- **Deliverables:**
  - Feature E (Business Impact Panel): editable `[survey inputs]` assumptions (orders/student/month, skipper share, AOV, batch size, solo vs. batched delivery cost), calculating orders uplift, delivery cost saved per order, and break-even batch size (all labeled **"Assumption"**)
- **Verification:** Editing any assumption updates all output metrics live.

---

## Phase 6: Polish, QA & 90-Second Demo Script
- **Status:** Done (`tsc --noEmit`, `npm run build`, full smoke verification, and `autopilot/README.md` complete)
- **Deliverables:**
  - Loading, empty, and error states across every screen
  - Zero dead buttons on the demo path
  - `autopilot/README.md` with setup, `.env.local` flags, mock/real switching, and 90-second video demo script
- **Verification:** `npm run build` passes cleanly and the 90-second demo script executes end-to-end without errors.
