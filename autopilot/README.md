# Swiggy Autopilot — Student Food Agent (Food for Thought 2.0)

> **Competition Rule:** Do **not** publish this repository publicly or push to a public repo without Swiggy's approval.

One agent managing a college student's three food buckets:
1. **Mess Backup:** Upload weekly mess menu (text or photo via Claude Vision), rate dishes once, get explainable skip-risk alerts, and pre-schedule ₹9 batched backups at a campus drop point.
2. **Budget Guard:** Tracks monthly pocket-money spend, computes daily safe-spend, recommends cheaper Food + Instamart combos, and enforces a hard stop at the limit.
3. **Squad Dineout:** 5-person group poll unlocking 3 Dineout options at 3+ votes, explicit table booking, and automatic per-person bill split.

---

## Real vs. Simulated Disclosure
- **Real / MCP (`SwiggyClient`):** Restaurant search, menus, Instamart product search, cart sync, order placement (guarded by explicit user confirmation + `COD`/`TEST_MODE`), tracking, Dineout search, and slot booking (`https://mcp.swiggy.com/food`, `/im`, `/dineout`).
- **Simulated ("Pilot logic"):** Campus batch drop slots (`1:15 PM`, `8:30 PM`) and shared delivery savings (`₹9` batched vs `₹39` solo). Swiggy MCP does not natively expose campus batching; every UI badge and `src/lib/pilot/batching.ts` clearly labels this as **Pilot logic (simulated)**.
- **Business Impact Panel:** All inputs (`[survey inputs]`) and outputs (uplift, delivery savings, break-even batch size) are labeled **Assumption**.

---

## How It Fulfills the Competition Outcomes
- **Hero Journey (Bad Mess Day → Budget Check → Batched Order → Live Tracker):** Weekly mess menu upload (text or Claude Vision) + one-tap dish rating (`like`/`skip`) drives an explainable skip-probability score. High-skip meals trigger 3 budget-safe Swiggy suggestions, explicit confirmation into a simulated ₹9 campus drop slot (**Pilot logic**), and a 5-stage live tracker.
- **Budget Guard & Hard Stop:** Calculates daily safe-spend (`₹/day`), surfaces cheaper **Food + Instamart** combos, and hard-blocks over-budget orders on server & client (testable via `Riya · Day 22` with `₹450` left vs. `Kabir · Day 5` with `₹3,400` left).
- **Adaptive Segments:** Onboarding persists *Hostel with mess paid*, *Hostel without mess*, and *Day scholar*, dynamically hiding the Mess tab for Day scholars.
- **Squad Dineout:** 5-person poll unlocks 3 Dineout options at 3+ votes, confirms table booking, and computes the per-person bill split.
- **Business Impact Panel:** Editable `[survey inputs]` (labeled **Assumption**) compute orders uplift, delivery cost saved per order, and break-even batch size.
- **Agent & MCP Proof:** All tool calls (`check_budget`, `search_food`, `search_instamart`, `build_cart`, `schedule_batch`, `search_dineout`, `book_table`, `calculate_split`, `mcp_tools_list`) appear live in the **What the agent did** drawer.

---

## Setup & Run Locally

### Autopilot App (`http://localhost:3000`)
```powershell
cd autopilot
npm install
copy .env.example .env.local
npm run dev
```

Open `http://localhost:3000`. Everything works **100% offline** out of the box with `USE_MOCK=true` and seeded JSON storage (`autopilot/data/store.json`).

### Optional: Run Original `client/` UI Alongside Autopilot
In a second terminal:
```powershell
cd client
npm install
$env:PORT=3001
npm start
```
Open `http://localhost:3001` and click the orange **Autopilot** button in the navbar/header to jump to `http://localhost:3000`.

### Environment Variables (`autopilot/.env.local`)
| Variable | Default | Purpose |
|---|---|---|
| `USE_MOCK` | `true` | `true` uses `MockSwiggyClient`; `false` enables `RealSwiggyClient` with automatic mock fallback on OAuth/network errors |
| `ANTHROPIC_API_KEY` | *(empty)* | Enables live Claude tool-use reasoning and Claude Vision menu photo parsing; falls back cleanly offline when empty |
| `SWIGGY_MCP_FOOD_URL` | `https://mcp.swiggy.com/food` | Swiggy Food MCP endpoint |
| `SWIGGY_MCP_IM_URL` | `https://mcp.swiggy.com/im` | Swiggy Instamart MCP endpoint |
| `SWIGGY_MCP_DINEOUT_URL` | `https://mcp.swiggy.com/dineout` | Swiggy Dineout MCP endpoint |
| `SWIGGY_MCP_ACCESS_TOKEN` | *(empty)* | Optional bearer token (or use the in-app **Swiggy OAuth PKCE** button) |
| `ALLOW_REAL_MCP_ORDERS` | `false` | Safety guard: keeps order placement in cart-sync / test mode unless explicitly set to `true` |

---

## Switching Mock ↔ Real Swiggy MCP
1. Set `USE_MOCK=false` in `autopilot/.env.local` and restart `npm run dev`.
2. In the **Swiggy MCP Inspector** (right panel on desktop, **Agent** button on mobile):
   - Click **Swiggy OAuth PKCE** to authenticate via OAuth 2.1 (`S256`), or paste a token via **Token**.
   - Click **Run `tools/list`** to inspect live tool schemas on `food`, `im`, and `dineout`.
3. If the token is missing/expired or offline, Autopilot automatically falls back to `MockSwiggyClient` and shows the fallback reason without breaking the UI.

---

## 90-Second Video Walkthrough Script

- **0:00 – 0:12 · Problem & Adaptive Onboarding:**  
  Start on **Home** (`Aarav · Day 18`, ₹1,650 left of ₹4,000). Click **Switch Mode** to quickly show **Hostel with mess paid / Hostel without mess / Day scholar**, noting how **Day scholar** hides the Mess module. Return to `Aarav · Day 18`.
- **0:12 – 0:35 · Hero Flow: Bad Mess Day Alert → Budget Check → Batched Order:**  
  Click **View Mess Backup & ₹9 Batched Picks**. Show `Monday Dinner: Tinda Masala & Lauki Dal` flagged at **84% High Skip** with the explainable rule. Click **Find ₹9 Batched Swiggy Backups**, point to the right-hand **What the agent did** drawer (`check_budget()` → `search_food()` → `search_instamart()`).
- **0:35 – 0:52 · Explicit Confirmation & Live Tracker:**  
  Pick a suggestion (e.g., *Homestyle Rajma Chawal Bowl*), review the **8:30 PM Dinner Drop (₹9 fee · Pilot logic)** confirmation modal, confirm (`COD`), and click **Next Stage** on the **Live Tracker** (`Scheduled → Confirmed → Preparing → Batch En Route → Delivered`).
- **0:52 – 1:08 · Budget Guard & Hard Stop (`Riya · Day 22`):**  
  In Demo Controls, switch to **Riya · Day 22 (Low Budget — ₹450 left)**. Open the **Budget** tab to show ₹56/day safe spend + sub-₹95 Instamart combos. Click **Try ₹549 Over-Budget Order** → confirm → show the agent's **Hard Stop** refusal and `build_cart() [blocked]` in the drawer.
- **1:08 – 1:22 · Squad Dineout (Secondary Flow):**  
  Open **Squad**, click **Simulate 5/5 Votes** → **Search Dineout (3 Matching Options)** → pick a slot → **Confirm Table Booking & Calculate Split** to show confirmation code and `₹260/person` split.
- **1:22 – 1:30 · Business Impact & Closing:**  
  Open **Impact** to show editable `[survey inputs]` (labeled **Assumption**): orders uplift, delivery savings/order, and break-even batch size.
