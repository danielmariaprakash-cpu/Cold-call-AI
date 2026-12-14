import { RETELL_DEFAULTS, TF_ENERGY_COMPANY } from '@/constants/tf-energy-kb';
import { createRetellOutboundCall } from '@/server/retell';
import { supabaseUpsertCall, supabaseUpsertLeads } from '@/server/supabase-rest';
import type { CallRecord, Lead } from '@/types/crm';

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      apiKey?: string;
      agentId?: string;
      fromNumber?: string;
      voiceId?: string;
      lead: Lead;
      supabaseUrl?: string;
      supabaseKey?: string;
    };

    const apiKey = body.apiKey || process.env.RETELL_API_KEY || '';
    const agentId = body.agentId || process.env.RETELL_AGENT_ID || RETELL_DEFAULTS.agentId;
    const fromNumber =
      body.fromNumber || process.env.RETELL_PHONE_NUMBER || TF_ENERGY_COMPANY.primaryReceivingNumberE164;

    const result = await createRetellOutboundCall({
      apiKey,
      agentId,
      fromNumber,
      lead: body.lead,
    });

    const now = new Date().toISOString();
    const callRecord: CallRecord = {
      id: result.call_id,
      retellCallId: result.call_id,
      leadId: body.lead.id,
      leadName: body.lead.name,
      phone: body.lead.phone,
      direction: 'outbound',
      fromNumber,
      toNumber: body.lead.phone,
      languageUsed: body.lead.preferredLanguage,
      voiceId: body.voiceId || '11labs-Giulia',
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
      startedAt: now,
      endedAt: null,
    };

    const sbUrl = body.supabaseUrl || process.env.SUPABASE_URL;
    const sbKey = body.supabaseKey || process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (sbUrl && sbKey) {
      await supabaseUpsertLeads({ url: sbUrl, key: sbKey }, [
        {
          ...body.lead,
          status: 'calling',
          attempts: body.lead.attempts + 1,
          lastAttemptAt: now,
          updatedAt: now,
        },
      ]);
      await supabaseUpsertCall({ url: sbUrl, key: sbKey }, callRecord);
    }

    return Response.json({ ok: true, call: result, callRecord });
  } catch (error) {
    return Response.json(
      {
        ok: false,
        error: error instanceof Error ? error.message : 'Failed to start Retell call',
      },
      { status: 400 }
    );
  }
}
