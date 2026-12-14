import { RETELL_DEFAULTS, TF_ENERGY_COMPANY } from '@/constants/tf-energy-kb';
import { parseLeadsFromCsv } from '@/server/csv-parser';
import { runGeminiPipelineMonitor } from '@/server/gemini-orchestrator';
import { createRetellOutboundCall } from '@/server/retell';
import { isWithinCallingWindow } from '@/server/rome-time';
import {
  supabaseFetchLeads,
  supabaseUpsertCall,
  supabaseUpsertLeads,
} from '@/server/supabase-rest';
import type { CallRecord, Lead } from '@/types/crm';

/**
 * 24/7 Cloud Auto-Caller Tick (runs even when mobile app is closed/inactive).
 * Trigger via Vercel Cron, Supabase pg_cron, or scripts/auto-caller-worker.mjs.
 */
async function runAutoCallTick(overrideBody?: {
  retellApiKey?: string;
  retellAgentId?: string;
  fromNumber?: string;
  csvAutoSyncUrl?: string;
  supabaseUrl?: string;
  supabaseKey?: string;
  forceOutsideHours?: boolean;
  batchLimit?: number;
}) {
  const sbUrl = overrideBody?.supabaseUrl || process.env.SUPABASE_URL || '';
  const sbKey = overrideBody?.supabaseKey || process.env.SUPABASE_SERVICE_ROLE_KEY || '';
  const retellApiKey = overrideBody?.retellApiKey || process.env.RETELL_API_KEY || '';
  const retellAgentId =
    overrideBody?.retellAgentId || process.env.RETELL_AGENT_ID || RETELL_DEFAULTS.agentId;
  const fromNumber =
    overrideBody?.fromNumber ||
    process.env.RETELL_PHONE_NUMBER ||
    TF_ENERGY_COMPANY.primaryReceivingNumberE164;
  const csvUrl = overrideBody?.csvAutoSyncUrl || process.env.CSV_AUTO_SYNC_URL || '';

  if (!sbUrl || !sbKey) {
    return {
      ok: false,
      skipped: true,
      reason: 'SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY required for unattended cloud auto-calling.',
    };
  }

  const creds = { url: sbUrl, key: sbKey };

  // 1. Auto-sync connected CSV URL if provided
  let csvImported = 0;
  if (csvUrl) {
    try {
      const csvRes = await fetch(csvUrl);
      if (csvRes.ok) {
        const csvText = await csvRes.text();
        const parsed = parseLeadsFromCsv(csvText, 'Auto CSV Sync');
        if (parsed.length > 0) {
          const existing = await supabaseFetchLeads(creds);
          const existingPhones = new Set(existing.map((l) => l.phone));
          const brandNew = parsed.filter((p) => !existingPhones.has(p.phone));
          if (brandNew.length > 0) {
            await supabaseUpsertLeads(creds, brandNew);
            csvImported = brandNew.length;
          }
        }
      }
    } catch (e) {
      console.error('CSV auto-sync failed:', e);
    }
  }

  // 2. Check Europe/Rome calling hours (09:00 - 20:00 Mon-Sat)
  if (!overrideBody?.forceOutsideHours && !isWithinCallingWindow(9, 20)) {
    return {
      ok: true,
      csvImported,
      callsTriggered: 0,
      reason: 'Outside Italy calling window (09:00–20:00 Europe/Rome, Mon–Sat).',
    };
  }

  if (!retellApiKey || !retellAgentId) {
    return {
      ok: false,
      csvImported,
      reason: 'RETELL_API_KEY or RETELL_AGENT_ID missing.',
    };
  }

  // 3. Pick eligible leads (new, callback due, or no_answer with attempts < 3 & cooldown > 30m)
  const leads = await supabaseFetchLeads(creds);
  const now = Date.now();
  const eligible = leads.filter((l) => {
    if (l.status === 'dnc' || l.status === 'not_interested' || l.status === 'visit_booked') {
      return false;
    }
    if (l.attempts >= 3) return false;
    if (l.status === 'new') return true;
    if (l.status === 'callback' && l.callbackAt && new Date(l.callbackAt).getTime() <= now) {
      return true;
    }
    if (l.status === 'no_answer') {
      const last = l.lastAttemptAt ? new Date(l.lastAttemptAt).getTime() : 0;
      return now - last >= 30 * 60 * 1000;
    }
    return false;
  });

  const batchLimit = Math.min(overrideBody?.batchLimit ?? 3, 5);
  let orderedEligible = eligible;
  const geminiKey = process.env.GEMINI_API_KEY || '';
  if (geminiKey && eligible.length > 1) {
    try {
      const monitor = await runGeminiPipelineMonitor({
        apiKey: geminiKey,
        leads: eligible,
        calls: [],
        logs: [],
        retellConfigured: true,
        whatsappConfigured: Boolean(process.env.WHATSAPP_ACCESS_TOKEN),
        supabaseConfigured: true,
        autoCallingEnabled: true,
        question: 'Order eligible leads by highest probability of booking a solar/HVAC survey.',
      });
      if (monitor.autoCallPriorityPhones.length > 0) {
        const rank = new Map(monitor.autoCallPriorityPhones.map((p, idx) => [p, idx]));
        orderedEligible = [...eligible].sort(
          (a, b) => (rank.get(a.phone) ?? 999) - (rank.get(b.phone) ?? 999)
        );
      }
    } catch (e) {
      console.warn('Gemini priority ordering skipped:', e);
    }
  }
  const batch = orderedEligible.slice(0, batchLimit);
  const triggeredCalls: string[] = [];

  for (const lead of batch) {
    const attemptTime = new Date().toISOString();
    // Write calling status BEFORE placing call to prevent double-dial
    const updatedLead: Lead = {
      ...lead,
      status: 'calling',
      attempts: lead.attempts + 1,
      lastAttemptAt: attemptTime,
      updatedAt: attemptTime,
    };
    await supabaseUpsertLeads(creds, [updatedLead]);

    try {
      const res = await createRetellOutboundCall({
        apiKey: retellApiKey,
        agentId: retellAgentId,
        fromNumber,
        lead,
      });

      const callRecord: CallRecord = {
        id: res.call_id,
        retellCallId: res.call_id,
        leadId: lead.id,
        leadName: lead.name,
        phone: lead.phone,
        direction: 'outbound',
        fromNumber,
        toNumber: lead.phone,
        languageUsed: lead.preferredLanguage,
        voiceId: '11labs-Giulia',
        voiceGender: 'female',
        status: 'pending',
        outcome: 'unknown',
        saidYes: false,
        durationSeconds: 0,
        summary: '',
        transcript: '',
        recordingUrl: null,
        answers: {},
        whatsappDispatched: false,
        emailDispatched: false,
        startedAt: attemptTime,
        endedAt: null,
      };
      await supabaseUpsertCall(creds, callRecord);
      triggeredCalls.push(res.call_id);
    } catch (callErr) {
      console.error(`Failed calling ${lead.phone}:`, callErr);
    }
  }

  return {
    ok: true,
    csvImported,
    eligibleCount: eligible.length,
    callsTriggered: triggeredCalls.length,
    callIds: triggeredCalls,
  };
}

export async function GET() {
  const result = await runAutoCallTick();
  return Response.json(result);
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  const result = await runAutoCallTick(body);
  return Response.json(result);
}
