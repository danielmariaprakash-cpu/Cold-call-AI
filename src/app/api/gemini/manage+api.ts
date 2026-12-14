import {
  analyzeCallTranscriptWithGemini,
  runGeminiPipelineMonitor,
} from '@/server/gemini-orchestrator';
import { supabaseFetchCalls, supabaseFetchLeads } from '@/server/supabase-rest';
import type { CallRecord, Lead, WhatsAppLog } from '@/types/crm';

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      action: 'monitor' | 'analyze_call' | 'ask';
      geminiApiKey?: string;
      geminiModel?: string;
      question?: string;
      leads?: Lead[];
      calls?: CallRecord[];
      followupLogs?: WhatsAppLog[];
      retellConfigured?: boolean;
      whatsappConfigured?: boolean;
      supabaseUrl?: string;
      supabaseKey?: string;
      autoCallingEnabled?: boolean;
      callToAnalyze?: {
        transcript: string;
        leadName: string;
        phone: string;
        direction: 'outbound' | 'inbound';
      };
    };

    const apiKey = body.geminiApiKey || process.env.GEMINI_API_KEY || '';
    const model = body.geminiModel || 'gemini-2.5-flash';

    if (body.action === 'analyze_call' && body.callToAnalyze) {
      const analysis = await analyzeCallTranscriptWithGemini({
        apiKey,
        model,
        ...body.callToAnalyze,
      });
      return Response.json({ ok: true, analysis });
    }

    let leads = body.leads ?? [];
    let calls = body.calls ?? [];
    const sbUrl = body.supabaseUrl || process.env.SUPABASE_URL;
    const sbKey = body.supabaseKey || process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (leads.length === 0 && sbUrl && sbKey) {
      [leads, calls] = await Promise.all([
        supabaseFetchLeads({ url: sbUrl, key: sbKey }),
        supabaseFetchCalls({ url: sbUrl, key: sbKey }),
      ]);
    }

    const report = await runGeminiPipelineMonitor({
      apiKey,
      model,
      leads,
      calls,
      logs: body.followupLogs ?? [],
      retellConfigured: Boolean(body.retellConfigured || process.env.RETELL_API_KEY),
      whatsappConfigured: Boolean(
        body.whatsappConfigured ||
          (process.env.WHATSAPP_PHONE_NUMBER_ID && process.env.WHATSAPP_ACCESS_TOKEN)
      ),
      supabaseConfigured: Boolean(sbUrl && sbKey),
      autoCallingEnabled: body.autoCallingEnabled ?? true,
      question: body.question,
    });

    return Response.json({ ok: true, report });
  } catch (error) {
    return Response.json(
      {
        ok: false,
        error: error instanceof Error ? error.message : 'Gemini orchestrator error',
      },
      { status: 400 }
    );
  }
}
