import {
  RETELL_DEFAULTS,
  TF_ENERGY_COMPANY,
  TF_ENERGY_QUESTION_BANK,
} from '@/constants/tf-energy-kb';
import { normalizePhoneE164 } from '@/server/csv-parser';
import { createRetellOutboundCall } from '@/server/retell';
import {
  supabaseFindLeadByPhone,
  supabaseInsertFollowupLog,
  supabaseUpsertLeads,
  supabaseUpsertMessage,
} from '@/server/supabase-rest';
import { dispatchEmailWebhook, sendWhatsAppCloudApi } from '@/server/whatsapp';
import type {
  ChatbotChannel,
  ChatbotMessage,
  LanguageCode,
  Lead,
  LeadStatus,
} from '@/types/crm';

export interface AutonomousChatbotInput {
  channel: ChatbotChannel;
  senderName?: string;
  senderPhone?: string;
  senderEmail?: string;
  subject?: string;
  messageBody: string;
  preferredLanguage?: LanguageCode;
  recentHistory?: Array<{ direction: 'inbound' | 'outbound'; body: string }>;
  existingLead?: Lead | null;
  credentials?: {
    geminiApiKey?: string;
    geminiModel?: string;
    retellApiKey?: string;
    retellAgentId?: string;
    retellPhoneNumber?: string;
    whatsappPhoneNumberId?: string;
    whatsappAccessToken?: string;
    smtpWebhookUrl?: string;
    supabaseUrl?: string;
    supabaseKey?: string;
  };
}

export interface AutonomousChatbotDecision {
  language: LanguageCode;
  intent:
    | 'book_survey'
    | 'interested_yes'
    | 'callback_request'
    | 'pricing_inquiry'
    | 'technical_question'
    | 'not_interested'
    | 'dnc'
    | 'general';
  leadStatus: LeadStatus;
  interestScore: number;
  projectInterest: string;
  visitDatetime: string | null;
  replySubject: string;
  replyText: string;
  shouldCallNow: boolean;
  shouldSendEmail: boolean;
  shouldSendWhatsApp: boolean;
  extractedAnswers: Record<string, string>;
}

export interface AutonomousChatbotResult {
  inboundMessage: ChatbotMessage;
  outboundMessage: ChatbotMessage;
  updatedLead: Lead | null;
  decision: AutonomousChatbotDecision;
  dispatches: {
    whatsappSent: boolean;
    emailSent: boolean;
    callTriggered: boolean;
    retellCallId?: string;
  };
}

export function detectClientLanguage(text: string, fallback: LanguageCode = 'it'): LanguageCode {
  const lower = text.toLowerCase();
  const englishSignals = [
    'hello',
    'hi ',
    'good morning',
    'good afternoon',
    'english',
    'solar',
    'quote',
    'price',
    'how much',
    'call me',
    'interested',
    'survey',
    'please',
    'thank you',
    'yes',
    'schedule',
  ];
  const italianSignals = [
    'buongiorno',
    'salve',
    'ciao',
    'fotovoltaico',
    'preventivo',
    'quanto costa',
    'chiamami',
    'sopralluogo',
    'bolletta',
    'accumulo',
    'grazie',
    'sì',
    'si ',
    'italiano',
  ];

  let enScore = 0;
  let itScore = 0;
  for (const w of englishSignals) if (lower.includes(w)) enScore += 1;
  for (const w of italianSignals) if (lower.includes(w)) itScore += 1;

  if (enScore > itScore && enScore >= 1) return 'en';
  if (itScore >= 1) return 'it';
  return fallback;
}

function buildDeterministicDecision(
  input: AutonomousChatbotInput
): AutonomousChatbotDecision {
  const lang = detectClientLanguage(
    `${input.subject ?? ''} ${input.messageBody}`,
    input.preferredLanguage ?? input.existingLead?.preferredLanguage ?? 'it'
  );
  const lower = `${input.subject ?? ''} ${input.messageBody}`.toLowerCase();
  const name =
    input.senderName?.trim() ||
    input.existingLead?.name ||
    (lang === 'en' ? 'Customer' : 'Gentile Cliente');

  const isDnc =
    lower.includes('do not call') ||
    lower.includes('stop') ||
    lower.includes('unsubscribe') ||
    lower.includes('non chiamat') ||
    lower.includes('cancellami');

  if (isDnc) {
    return {
      language: lang,
      intent: 'dnc',
      leadStatus: 'dnc',
      interestScore: 0,
      projectInterest: input.existingLead?.projectInterest || 'Fotovoltaico + Accumulo',
      visitDatetime: null,
      replySubject:
        lang === 'en'
          ? 'TF ENERGY SRL — Opt-out Confirmed'
          : 'TF ENERGY SRL — Rimozione Confermata',
      replyText:
        lang === 'en'
          ? `Hello ${name}, understood. Your contact details have been removed from our automated outreach immediately. Have a great day.`
          : `Buongiorno ${name}, ricevuto. Abbiamo rimosso immediatamente il suo contatto dalle nostre comunicazioni automatiche. Le auguriamo una buona giornata.`,
      shouldCallNow: false,
      shouldSendEmail: input.channel === 'email',
      shouldSendWhatsApp: input.channel === 'whatsapp',
      extractedAnswers: { '10.4': 'DNC requested automatically via chatbot' },
    };
  }

  const wantsCall =
    lower.includes('call me') ||
    lower.includes('phone call') ||
    lower.includes('chiamami') ||
    lower.includes('richiam') ||
    lower.includes('telefona');

  const wantsSurveyOrYes =
    lower.includes('sopralluogo') ||
    lower.includes('survey') ||
    lower.includes('book') ||
    lower.includes('prenot') ||
    lower.includes('confermo') ||
    lower.includes('domani') ||
    lower.includes('tomorrow') ||
    lower.includes('yes') ||
    lower.includes('va bene') ||
    lower.includes('procediamo') ||
    lower.includes('appuntamento');

  const mentionsAc =
    lower.includes('clima') ||
    lower.includes('condizion') ||
    lower.includes('air cond') ||
    lower.includes('12000') ||
    lower.includes('19');

  const mentionsEv = lower.includes('colonnina') || lower.includes('ev') || lower.includes('auto elettrica');

  const projectInterest = mentionsAc
    ? 'Climatizzatore 12.000 BTU (€19/mese)'
    : mentionsEv
    ? 'Colonnina EV + Fotovoltaico'
    : input.existingLead?.projectInterest || 'Fotovoltaico + Accumulo';

  const surveySlot = wantsSurveyOrYes
    ? lower.includes('domani') || lower.includes('tomorrow')
      ? 'Tomorrow · 15:00 Europe/Rome'
      : 'Next Available · 10:30 Europe/Rome'
    : null;

  if (lang === 'en') {
    const body = wantsSurveyOrYes
      ? `Hello ${name}! Our AI Energy Assistant has automatically registered your FREE technical site survey request for ${projectInterest} (${surveySlot}). All-inclusive solution from €99/month (120 instalments, VAT incl.), 30-year panel warranty, 50%/36% tax deductions. You will also receive email confirmation and our Retell AI voice line ${TF_ENERGY_COMPANY.primaryReceivingNumber} is active 24/7 if you wish to talk live.`
      : wantsCall
      ? `Hello ${name}! Our AI Voice Assistant Giulia (${TF_ENERGY_COMPANY.primaryReceivingNumber}) is automatically placing a call to you right now in English to answer all questions about ${projectInterest} (€99/month Solar+Storage or €19/month AC) and schedule your free survey.`
      : `Hello ${name}! I am TF ENERGY SRL's 24/7 AI Assistant. Here are our turnkey packages: Photovoltaic + Storage from €99/month (120 instalments, VAT included, 30-year warranty, ENEA paperwork included) and Air Conditioning 12,000 BTU from €19/month. Reply with your city and roof type to book your FREE no-obligation site survey automatically!`;

    return {
      language: 'en',
      intent: wantsCall ? 'callback_request' : wantsSurveyOrYes ? 'book_survey' : 'pricing_inquiry',
      leadStatus: wantsSurveyOrYes ? 'visit_booked' : wantsCall ? 'callback' : 'interested',
      interestScore: wantsSurveyOrYes ? 9 : 7,
      projectInterest,
      visitDatetime: surveySlot,
      replySubject: `TF ENERGY SRL — ${wantsSurveyOrYes ? 'Free Site Survey Confirmed' : 'Solar & Energy AI Assistance'}`,
      replyText: body,
      shouldCallNow: wantsCall,
      shouldSendEmail: Boolean(input.senderEmail || input.existingLead?.email),
      shouldSendWhatsApp: Boolean(input.senderPhone || input.existingLead?.phone),
      extractedAnswers: {
        '7.1': projectInterest,
        ...(surveySlot ? { '9.3': surveySlot } : {}),
      },
    };
  }

  const bodyIt = wantsSurveyOrYes
    ? `Buongiorno ${name}! Ho registrato automaticamente la sua richiesta per il sopralluogo tecnico GRATUITO (${projectInterest} — ${surveySlot}). Le confermo la formula tutto incluso da €99/mese (120 rate, IVA inclusa, garanzia pannelli 30 anni, pratiche ENEA e detrazione 50%/36%). Le abbiamo inviato anche il riepilogo completo e il nostro numero AI ${TF_ENERGY_COMPANY.primaryReceivingNumber} è sempre attivo.`
    : wantsCall
    ? `Buongiorno ${name}! La nostra assistente vocale AI Giulia (${TF_ENERGY_COMPANY.primaryReceivingNumber}) la sta contattando automaticamente ora per darle tutte le informazioni su ${projectInterest} e fissare il sopralluogo gratuito.`
    : `Buongiorno ${name}! Sono l'Assistente AI automatico di TF ENERGY SRL (Casale di Scodosia, PD). Offriamo Fotovoltaico + Accumulo chiavi in mano da €99/mese (120 rate IVA incl., fino all'80% di risparmio in bolletta, garanzia 30 anni) e Climatizzatore 12.000 BTU da €19/mese. Mi scriva comune e tipologia di abitazione per prenotare subito il sopralluogo gratuito senza impegno!`;

  return {
    language: 'it',
    intent: wantsCall ? 'callback_request' : wantsSurveyOrYes ? 'book_survey' : 'pricing_inquiry',
    leadStatus: wantsSurveyOrYes ? 'visit_booked' : wantsCall ? 'callback' : 'interested',
    interestScore: wantsSurveyOrYes ? 9 : 7,
    projectInterest,
    visitDatetime: surveySlot,
    replySubject: `TF ENERGY SRL — ${wantsSurveyOrYes ? 'Conferma Sopralluogo Gratuito' : 'Assistenza AI Fotovoltaico & Energia'}`,
    replyText: bodyIt,
    shouldCallNow: wantsCall,
    shouldSendEmail: Boolean(input.senderEmail || input.existingLead?.email),
    shouldSendWhatsApp: Boolean(input.senderPhone || input.existingLead?.phone),
    extractedAnswers: {
      '7.1': projectInterest,
      ...(surveySlot ? { '9.3': surveySlot } : {}),
    },
  };
}

async function generateDecisionWithGemini(
  input: AutonomousChatbotInput,
  fallback: AutonomousChatbotDecision
): Promise<AutonomousChatbotDecision> {
  const apiKey = input.credentials?.geminiApiKey || process.env.GEMINI_API_KEY || '';
  if (!apiKey) return fallback;

  const model = input.credentials?.geminiModel || 'gemini-2.5-flash';
  const kbSummary = `
Company: ${TF_ENERGY_COMPANY.legalName} (${TF_ENERGY_COMPANY.tagline})
Offices: ${TF_ENERGY_COMPANY.offices.registered}; ${TF_ENERGY_COMPANY.offices.logistics}
Track Record: ${TF_ENERGY_COMPANY.trackRecord.installations} installations, ${TF_ENERGY_COMPANY.trackRecord.googleRating} rating, ${TF_ENERGY_COMPANY.trackRecord.panelWarrantyYears}-year panel warranty, up to ${TF_ENERGY_COMPANY.trackRecord.maxBillSavingsPercent}% bill savings.
Offers: ${TF_ENERGY_COMPANY.offers.photovoltaicStorage.name} (${TF_ENERGY_COMPANY.offers.photovoltaicStorage.priceLabel}); ${TF_ENERGY_COMPANY.offers.airConditioner.name} (${TF_ENERGY_COMPANY.offers.airConditioner.priceLabel}); ${TF_ENERGY_COMPANY.offers.taxDeductions}.
Phone/Voice AI: ${TF_ENERGY_COMPANY.primaryReceivingNumber}, Email: ${TF_ENERGY_COMPANY.email}
Key Questions covered: ${TF_ENERGY_QUESTION_BANK.slice(0, 12)
    .map((q) => `${q.id}:${q.fieldKey}`)
    .join(', ')}
`;

  const systemInstruction = `You are TF ENERGY SRL's 100% Autonomous Omnichannel AI Chatbot (handling WhatsApp, Email, and Call follow-ups with ZERO human intervention).
Language policy: Italian first unless client wrote in English or asked for English; switch immediately to English if so.
Return STRICT JSON matching:
{
  "language": "it" | "en",
  "intent": "book_survey" | "interested_yes" | "callback_request" | "pricing_inquiry" | "technical_question" | "not_interested" | "dnc" | "general",
  "leadStatus": "new" | "interested" | "visit_booked" | "callback" | "not_interested" | "dnc",
  "interestScore": number (0..10),
  "projectInterest": string,
  "visitDatetime": string | null,
  "replySubject": string,
  "replyText": string (concise, warm, accurate, actionable next step),
  "shouldCallNow": boolean,
  "shouldSendEmail": boolean,
  "shouldSendWhatsApp": boolean,
  "extractedAnswers": object of string->string
}`;

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemInstruction }] },
          contents: [
            {
              role: 'user',
              parts: [
                {
                  text: JSON.stringify({
                    kb: kbSummary,
                    channel: input.channel,
                    senderName: input.senderName,
                    senderPhone: input.senderPhone,
                    senderEmail: input.senderEmail,
                    subject: input.subject,
                    messageBody: input.messageBody,
                    existingLead: input.existingLead,
                    recentHistory: input.recentHistory ?? [],
                  }),
                },
              ],
            },
          ],
          generationConfig: { temperature: 0.25, responseMimeType: 'application/json' },
        }),
      }
    );
    if (!res.ok) return fallback;
    const data = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const raw = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<AutonomousChatbotDecision>;
    return {
      ...fallback,
      ...parsed,
      language: parsed.language === 'en' ? 'en' : parsed.language === 'it' ? 'it' : fallback.language,
      replyText: parsed.replyText?.trim() || fallback.replyText,
      replySubject: parsed.replySubject?.trim() || fallback.replySubject,
      extractedAnswers: {
        ...fallback.extractedAnswers,
        ...(parsed.extractedAnswers ?? {}),
      },
    };
  } catch {
    return fallback;
  }
}

export async function handleAutonomousClientInteraction(
  input: AutonomousChatbotInput
): Promise<AutonomousChatbotResult> {
  const now = new Date().toISOString();
  const creds = input.credentials ?? {};
  const sbUrl = creds.supabaseUrl || process.env.SUPABASE_URL || '';
  const sbKey = creds.supabaseKey || process.env.SUPABASE_SERVICE_ROLE_KEY || '';
  const hasSupabase = Boolean(sbUrl && sbKey);

  const cleanPhone = input.senderPhone ? normalizePhoneE164(input.senderPhone) : '';
  let lead = input.existingLead ?? null;
  if (!lead && hasSupabase && cleanPhone) {
    lead = await supabaseFindLeadByPhone({ url: sbUrl, key: sbKey }, cleanPhone).catch(() => null);
  }

  const fallbackDecision = buildDeterministicDecision({ ...input, existingLead: lead });
  const decision = await generateDecisionWithGemini(
    { ...input, existingLead: lead },
    fallbackDecision
  );

  const contactLabel =
    input.senderName?.trim() ||
    lead?.name ||
    cleanPhone ||
    input.senderEmail ||
    'TF ENERGY Client';

  const resolvedPhone = cleanPhone || lead?.phone || '';
  const resolvedEmail = input.senderEmail?.trim() || lead?.email || '';
  const actionsTaken: string[] = [];

  // 1. Dispatch WhatsApp reply automatically when on WhatsApp or requested with phone
  let whatsappSent = false;
  const waPhoneNumberId = creds.whatsappPhoneNumberId || process.env.WHATSAPP_PHONE_NUMBER_ID || '';
  const waAccessToken = creds.whatsappAccessToken || process.env.WHATSAPP_ACCESS_TOKEN || '';
  if ((input.channel === 'whatsapp' || decision.shouldSendWhatsApp) && resolvedPhone) {
    const waRes = await sendWhatsAppCloudApi({
      phoneNumberId: waPhoneNumberId,
      accessToken: waAccessToken,
      toPhone: resolvedPhone,
      textBody: decision.replyText,
    });
    whatsappSent = waRes.ok;
    actionsTaken.push(
      waRes.ok ? 'WhatsApp Cloud Auto-Reply Sent' : 'WhatsApp AI Reply Prepared (Cloud Queue)'
    );
  }

  // 2. Dispatch Email auto-reply when on Email or when lead email is known
  let emailSent = false;
  const smtpUrl = creds.smtpWebhookUrl || process.env.SMTP_WEBHOOK_URL || '';
  if ((input.channel === 'email' || decision.shouldSendEmail) && resolvedEmail && smtpUrl) {
    const emailRes = await dispatchEmailWebhook({
      webhookUrl: smtpUrl,
      toEmail: resolvedEmail,
      subject: decision.replySubject,
      textBody: `${decision.replyText}\n\n--\n${TF_ENERGY_COMPANY.legalName}\nTel/AI Voice: ${TF_ENERGY_COMPANY.primaryReceivingNumber}\nWeb: ${TF_ENERGY_COMPANY.website}`,
    });
    emailSent = emailRes.ok;
    if (emailRes.ok) actionsTaken.push('Auto Email Sent');
  } else if (input.channel === 'email') {
    actionsTaken.push('Email AI Reply Prepared');
  }

  // 3. Place autonomous Retell AI female call if client requested a call or needs immediate callback
  let callTriggered = false;
  let retellCallId: string | undefined;
  const retellApiKey = creds.retellApiKey || process.env.RETELL_API_KEY || '';
  const retellAgentId = creds.retellAgentId || process.env.RETELL_AGENT_ID || RETELL_DEFAULTS.agentId;
  const fromNumber =
    creds.retellPhoneNumber ||
    process.env.RETELL_PHONE_NUMBER ||
    TF_ENERGY_COMPANY.primaryReceivingNumberE164;

  if (decision.shouldCallNow && retellApiKey && retellAgentId && resolvedPhone) {
    try {
      const callRes = await createRetellOutboundCall({
        apiKey: retellApiKey,
        agentId: retellAgentId,
        fromNumber,
        lead: {
          id: lead?.id || `lead_chat_${Date.now()}`,
          name: contactLabel,
          phone: resolvedPhone,
          city: lead?.city || 'Veneto',
          projectInterest: decision.projectInterest,
          preferredLanguage: decision.language,
          notes: `Triggered automatically from ${input.channel} chatbot: ${input.messageBody.slice(0, 140)}`,
        },
      });
      callTriggered = true;
      retellCallId = callRes.call_id;
      actionsTaken.push(`Retell AI Female Call Started (${callRes.call_id})`);
    } catch {
      actionsTaken.push('Retell Callback Scheduled');
    }
  } else if (decision.shouldCallNow) {
    actionsTaken.push('Retell Callback Queued');
  }

  actionsTaken.push(`Lead -> ${decision.leadStatus}`);

  // 4. Build updated Lead & Omnichannel Message pair
  const updatedLead: Lead | null =
    lead || resolvedPhone
      ? {
          id: lead?.id || `lead_omni_${Date.now()}`,
          name: contactLabel,
          phone: resolvedPhone || lead?.phone || '',
          email: resolvedEmail,
          city: lead?.city || '',
          address: lead?.address || '',
          projectInterest: decision.projectInterest || lead?.projectInterest || 'Fotovoltaico + Accumulo',
          source: lead?.source || `AI ${input.channel.toUpperCase()} Chatbot`,
          preferredLanguage: decision.language,
          status: decision.leadStatus,
          attempts: lead?.attempts ?? 0,
          lastAttemptAt: lead?.lastAttemptAt ?? now,
          callbackAt: decision.leadStatus === 'callback' ? now : lead?.callbackAt ?? null,
          visitDatetime: decision.visitDatetime ?? lead?.visitDatetime ?? null,
          interestScore: decision.interestScore,
          whatsappSent: Boolean(lead?.whatsappSent || whatsappSent),
          emailSent: Boolean(lead?.emailSent || emailSent),
          notes: `${lead?.notes ? `${lead.notes} | ` : ''}[${input.channel.toUpperCase()} AI]: ${decision.intent}`,
          createdAt: lead?.createdAt ?? now,
          updatedAt: now,
          syncedToCloud: hasSupabase,
        }
      : null;

  const inboundMessage: ChatbotMessage = {
    id: `msg_in_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    leadId: updatedLead?.id ?? null,
    leadName: contactLabel,
    channel: input.channel,
    direction: 'inbound',
    sender: resolvedPhone || resolvedEmail || contactLabel,
    recipient:
      input.channel === 'email'
        ? TF_ENERGY_COMPANY.email
        : TF_ENERGY_COMPANY.primaryReceivingNumber,
    subject: input.subject || `${input.channel.toUpperCase()} Inbound`,
    body: input.messageBody,
    language: decision.language,
    aiHandled: true,
    aiIntent: decision.intent,
    actionsTaken: [],
    status: 'delivered',
    createdAt: now,
  };

  const outboundMessage: ChatbotMessage = {
    id: `msg_out_${Date.now() + 1}_${Math.random().toString(36).slice(2, 6)}`,
    leadId: updatedLead?.id ?? null,
    leadName: contactLabel,
    channel: input.channel,
    direction: 'outbound',
    sender:
      input.channel === 'email'
        ? `Giulia AI <${TF_ENERGY_COMPANY.email}>`
        : `Giulia AI (${TF_ENERGY_COMPANY.primaryReceivingNumber})`,
    recipient: resolvedPhone || resolvedEmail || contactLabel,
    subject: decision.replySubject,
    body: decision.replyText,
    language: decision.language,
    aiHandled: true,
    aiIntent: decision.intent,
    actionsTaken,
    status:
      (input.channel === 'whatsapp' && whatsappSent) ||
      (input.channel === 'email' && emailSent) ||
      callTriggered
        ? 'replied'
        : 'queued',
    createdAt: new Date(Date.now() + 250).toISOString(),
  };

  // 5. Persist everything automatically to Supabase Cloud DB if configured
  if (hasSupabase) {
    const sb = { url: sbUrl, key: sbKey };
    try {
      if (updatedLead?.phone) {
        await supabaseUpsertLeads(sb, [updatedLead]);
      }
      await supabaseUpsertMessage(sb, inboundMessage);
      await supabaseUpsertMessage(sb, outboundMessage);
      if (resolvedPhone && (whatsappSent || emailSent)) {
        await supabaseInsertFollowupLog(sb, {
          id: `omni_log_${Date.now()}`,
          leadId: updatedLead?.id ?? null,
          callId: null,
          phone: resolvedPhone,
          language: decision.language,
          messageBody: decision.replyText,
          channel: emailSent && !whatsappSent ? 'email_followup' : 'whatsapp_cloud_api',
          status: whatsappSent || emailSent ? 'sent' : 'queued',
          externalMessageId: retellCallId ?? null,
          createdAt: now,
        });
      }
    } catch (err) {
      console.error('Supabase omnichannel persistence warning:', err);
    }
  }

  return {
    inboundMessage,
    outboundMessage,
    updatedLead,
    decision,
    dispatches: {
      whatsappSent,
      emailSent,
      callTriggered,
      retellCallId,
    },
  };
}
