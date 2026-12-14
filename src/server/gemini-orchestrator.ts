import { TF_ENERGY_COMPANY, TF_ENERGY_QUESTION_BANK } from '@/constants/tf-energy-kb';
import type {
  CallRecord,
  GeminiMonitorReport,
  LanguageCode,
  Lead,
  WhatsAppLog,
} from '@/types/crm';

const GEMINI_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';

async function callGeminiJson<T>(params: {
  apiKey: string;
  model?: string;
  systemInstruction: string;
  userPrompt: string;
}): Promise<T> {
  const { apiKey, model = 'gemini-2.5-flash', systemInstruction, userPrompt } = params;
  if (!apiKey) {
    throw new Error('Gemini API Key is missing. Add it in Profile & AI settings.');
  }

  const res = await fetch(`${GEMINI_BASE}/${model}:generateContent?key=${encodeURIComponent(apiKey)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: systemInstruction }] },
      contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
      generationConfig: {
        temperature: 0.25,
        responseMimeType: 'application/json',
      },
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gemini API failed (${res.status}): ${errText}`);
  }

  const data = (await res.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };

  const text = data.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
  if (!text) {
    throw new Error('Gemini returned an empty response');
  }

  return JSON.parse(text) as T;
}

export async function runGeminiPipelineMonitor(params: {
  apiKey: string;
  model?: string;
  leads: Lead[];
  calls: CallRecord[];
  logs: WhatsAppLog[];
  retellConfigured: boolean;
  whatsappConfigured: boolean;
  supabaseConfigured: boolean;
  autoCallingEnabled: boolean;
  question?: string;
}): Promise<GeminiMonitorReport> {
  const {
    apiKey,
    model,
    leads,
    calls,
    logs,
    retellConfigured,
    whatsappConfigured,
    supabaseConfigured,
    autoCallingEnabled,
    question,
  } = params;

  // Provide local deterministic fallback summary if no Gemini key is provided yet
  if (!apiKey) {
    const yesLeads = leads.filter(
      (l) => l.status === 'interested' || l.status === 'visit_booked'
    );
    const unfollowedYes = yesLeads.filter((l) => !l.whatsappSent);
    const pendingLeads = leads.filter(
      (l) => l.status === 'new' || l.status === 'no_answer' || l.status === 'callback'
    );
    const alerts: string[] = [];
    if (!retellConfigured) alerts.push('Retell AI API key / Female Agent ID not configured yet.');
    if (!whatsappConfigured) alerts.push('WhatsApp Cloud API credentials not configured (using deep-link fallback).');
    if (!supabaseConfigured) alerts.push('Supabase Cloud DB not connected (running on local SQLite only).');
    if (unfollowedYes.length > 0) alerts.push(`${unfollowedYes.length} client(s) said YES and still need WhatsApp follow-up.`);

    return {
      healthScore: retellConfigured && supabaseConfigured ? 88 : 68,
      statusLabel: retellConfigured ? 'attention' : 'setup_needed',
      executiveSummary: `Im Cold Call Agent monitors ${leads.length} clients, ${calls.length} Retell female AI calls on ${TF_ENERGY_COMPANY.primaryReceivingNumber}, and ${logs.length} WhatsApp follow-ups. ${pendingLeads.length} leads are ready for automatic calling.`,
      anomaliesAndAlerts: alerts,
      recommendedNextActions: [
        ...unfollowedYes.slice(0, 2).map((l) => ({
          actionType: 'send_whatsapp' as const,
          title: `Send WhatsApp Follow-Up to ${l.name}`,
          detail: `Client showed interest (${l.preferredLanguage.toUpperCase()})`,
          targetPhone: l.phone,
        })),
        ...pendingLeads.slice(0, 2).map((l) => ({
          actionType: 'call_lead' as const,
          title: `Prioritize AI Call to ${l.name}`,
          detail: `${l.projectInterest} (${l.preferredLanguage.toUpperCase()})`,
          targetPhone: l.phone,
        })),
      ],
      autoCallPriorityPhones: pendingLeads.map((l) => l.phone),
      answerToUser: question
        ? 'Add your Gemini API Key in Profile & AI to enable live Gemini 2.5 reasoning; showing local pipeline diagnostics above.'
        : 'Local diagnostics complete. Add Gemini API Key for live AI management.',
      generatedAt: new Date().toISOString(),
    };
  }

  const snapshot = {
    appName: 'Im Cold Call Agent',
    company: TF_ENERGY_COMPANY.legalName,
    receivingNumber: TF_ENERGY_COMPANY.primaryReceivingNumber,
    infra: {
      retellConfigured,
      whatsappConfigured,
      supabaseConfigured,
      autoCallingEnabled,
    },
    counts: {
      totalLeads: leads.length,
      newLeads: leads.filter((l) => l.status === 'new').length,
      yesOrBooked: leads.filter((l) => l.status === 'interested' || l.status === 'visit_booked').length,
      dnc: leads.filter((l) => l.status === 'dnc').length,
      totalCalls: calls.length,
      inboundCalls: calls.filter((c) => c.direction === 'inbound').length,
      followupLogs: logs.length,
    },
    leadsSample: leads.slice(0, 25).map((l) => ({
      name: l.name,
      phone: l.phone,
      city: l.city,
      lang: l.preferredLanguage,
      status: l.status,
      attempts: l.attempts,
      interestScore: l.interestScore,
      whatsappSent: l.whatsappSent,
      projectInterest: l.projectInterest,
    })),
    recentCalls: calls.slice(0, 10).map((c) => ({
      leadName: c.leadName,
      phone: c.phone,
      direction: c.direction,
      lang: c.languageUsed,
      outcome: c.outcome,
      saidYes: c.saidYes,
      answersCount: Object.keys(c.answers).length,
      whatsappDispatched: c.whatsappDispatched,
      summary: c.summary,
    })),
  };

  const systemInstruction = `You are the Gemini AI Operations Manager & Process Monitor for "Im Cold Call Agent" (serving TF ENERGY SRL on +39 351 060 9144).
You oversee the ENTIRE pipeline: CSV lead ingestion, Retell AI female voice cold calling (Italian 1st, English fallback), inbound +39 351 060 9144 call handling, 46-question extraction, Excel/Supabase cloud storage, and automated WhatsApp/Email follow-up when clients say YES.
Return ONLY valid JSON matching:
{
  "healthScore": number (0-100),
  "statusLabel": "optimal" | "attention" | "setup_needed",
  "executiveSummary": string,
  "anomaliesAndAlerts": string[],
  "recommendedNextActions": [{ "actionType": "call_lead" | "send_whatsapp" | "sync_csv" | "configure_retell" | "review_qa", "title": string, "detail": string, "targetPhone": string }],
  "autoCallPriorityPhones": string[],
  "answerToUser": string
}`;

  const userPrompt = `Pipeline Snapshot:\n${JSON.stringify(snapshot, null, 2)}\n\nOperator Request: ${
    question || 'Perform a full pipeline monitoring audit, prioritize next calls, and flag any missed WhatsApp follow-ups or config gaps.'
  }`;

  const result = await callGeminiJson<Omit<GeminiMonitorReport, 'generatedAt'>>({
    apiKey,
    model,
    systemInstruction,
    userPrompt,
  });

  return {
    ...result,
    generatedAt: new Date().toISOString(),
  };
}

export async function analyzeCallTranscriptWithGemini(params: {
  apiKey: string;
  model?: string;
  transcript: string;
  leadName: string;
  phone: string;
  direction: 'outbound' | 'inbound';
}): Promise<{
  languageUsed: LanguageCode;
  outcome: CallRecord['outcome'];
  saidYes: boolean;
  interestScore: number | null;
  summary: string;
  answers: Record<string, string>;
  personalizedWhatsappMessage: string;
}> {
  const { apiKey, model, transcript, leadName, phone, direction } = params;
  const qbKeys = TF_ENERGY_QUESTION_BANK.map((q) => `${q.id} (${q.fieldKey}): ${q.italian} / ${q.english}`).join('\n');

  const systemInstruction = `You are Gemini AI Call Analyst for Im Cold Call Agent (TF ENERGY SRL, +39 351 060 9144).
Analyze the call transcript and extract every answered question from the TF ENERGY Question Bank.
Return ONLY valid JSON:
{
  "languageUsed": "it" | "en",
  "outcome": "visit_booked" | "interested_yes" | "callback" | "not_interested" | "dnc" | "no_answer",
  "saidYes": boolean,
  "interestScore": number | null,
  "summary": string,
  "answers": { "<questionId e.g. 2.1>": "<concise answer>" },
  "personalizedWhatsappMessage": string (written in languageUsed, warm & concise for TF ENERGY SRL)
}`;

  const userPrompt = `Client: ${leadName} (${phone}, ${direction})
Question Bank Reference:
${qbKeys}

Transcript:
${transcript || '(No transcript text available)'}`;

  return callGeminiJson({
    apiKey,
    model,
    systemInstruction,
    userPrompt,
  });
}
