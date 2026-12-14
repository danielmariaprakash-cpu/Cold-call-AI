# Im Cold Call Agent — AI Cold Calling, Gemini Monitor & CRM Mobile App

Cross-platform Expo (iOS, Android, Web) mobile app + cloud API backend named **Im Cold Call Agent**, designed in **Figma** (`https://www.figma.com/design/0fQval64KY7e33SlXGHrh4`) and managed by **Google Gemini** (`gemini-2.5-flash`) for **TF ENERGY SRL** (`P.IVA 05219770285`).

## Core Capabilities Implemented

1. **Google Gemini AI Manager, Monitor & Process Orchestrator**
   - `src/server/gemini-orchestrator.ts` + `src/app/api/gemini/manage+api.ts`:
   - **Monitors & Audits Entire Process**: Computes pipeline Health Score (0–100), flags missed WhatsApp follow-ups or config gaps, prioritizes CSV leads for automatic calling (`src/app/api/cron/auto-call+api.ts`), and answers operator questions inside the app's **Gemini Manager & Monitor** modal (`src/app/index.tsx`).
   - **Transcript Verification & Q&A Enrichment**: Automatically verifies all 46 Question Bank answers (`1.1`–`10.4`), detects Italian vs English language, and personalizes WhatsApp & Email follow-ups inside `src/app/api/retell/webhook+api.ts` and `src/app/calls.tsx`.

2. **Italian-First, English-Fallback Retell AI Female Voice Agent**
   - Uses **Retell AI** (`src/server/retell.ts`) with a **female voice** (`11labs-Giulia`, `11labs-Bianca`, `11labs-Matilda`, or live-fetched female voices from Retell's `/list-voices` endpoint).
   - Starts every call in **Italian** and automatically switches to **English** if the client speaks English (`src/constants/tf-energy-kb.ts`).

3. **Outbound & Inbound Handling for `+39 351 060 9144`**
   - Outbound calls use `+393510609144` as `from_number` (`src/app/api/retell/call+api.ts`).
   - Inbound calls received on `+39 351 060 9144` hit `src/app/api/retell/inbound+api.ts`, look up the client in Supabase, greet them by name in their language, and log all answers via `src/app/api/retell/webhook+api.ts`.

4. **24/7 Unattended Automatic Calling (Runs When App Is Closed)**
   - `src/app/api/cron/auto-call+api.ts` + `vercel.json` (every 5 minutes) + `scripts/auto-caller-worker.mjs`.

5. **Automatic WhatsApp & Email Follow-Up on "YES"**
   - Automatically dispatches bilingual Italian/English WhatsApp messages (`src/server/whatsapp.ts`), optional email follow-up, and alerts `+39 351 060 9144`.

6. **In-App Excel (`.xlsx`), CSV Auto-Connect, Cloud DB & Secure User Profile**
   - **Excel**: Auto-saves `tf_energy_cold_calls.xlsx` (`src/services/excel-service.ts`) with 3 sheets + in-app preview + share (`src/app/excel.tsx`).
   - **CSV**: Local `.csv` picker (`assets/sample-leads.csv`) & remote CSV URL auto-sync (`src/services/csv-service.ts`).
   - **Cloud DB**: Offline-first `expo-sqlite` (`src/services/local-db.ts`) synced with **Supabase** (`supabase/schema.sql`).
   - **Secure Profile**: `expo-secure-store` + private file vault (`src/services/secure-storage.ts`) + uploaded brand logo (`assets/images/logo.png`).
