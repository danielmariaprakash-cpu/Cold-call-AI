import { TF_ENERGY_COMPANY } from '@/constants/tf-energy-kb';
import { normalizePhoneE164 } from '@/server/csv-parser';
import { analyzeCallTranscriptWithGemini } from '@/server/gemini-orchestrator';
import {
  supabaseFindLeadByPhone,
  supabaseInsertFollowupLog,
  supabaseUpsertCall,
  supabaseUpsertLeads,
  supabaseUpsertMessage,
} from '@/server/supabase-rest';
import {
  buildClientFollowupDraft,
  dispatchEmailWebhook,
  sendWhatsAppCloudApi,
} from '@/server/whatsapp';
import type { CallRecord, LanguageCode, Lead, LeadStatus } from '@/types/crm';

function mapOutcomeToLeadStatus(outcome: CallRecord['outcome']): LeadStatus {
  switch (outcome) {
    case 'visit_booked':
      return 'visit_booked';
    case 'interested_yes':
      return 'interested';
    case 'callback':
      return 'callback';
    case 'not_interested':
      return 'not_interested';
    case 'dnc':
      return 'dnc';
    case 'no_answer':
      return 'no_answer';
    default:
      return 'interested';
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      event?: string;
      call?: Record<string, any>;
    };

    const event = body.event ?? 'call_analyzed';
    const call = body.call;
    if (!call) {
      return Response.json({ ok: true, ignored: 'No call payload' });
    }

    const retellCallId = String(call.call_id ?? '');
    const direction = call.direction === 'inbound' ? 'inbound' : 'outbound';
    const fromNumber = normalizePhoneE164(
      call.from_number || TF_ENERGY_COMPANY.primaryReceivingNumberE164
    );
    const toNumber = normalizePhoneE164(
      call.to_number || TF_ENERGY_COMPANY.primaryReceivingNumberE164
    );
    const clientPhone = direction === 'inbound' ? fromNumber : toNumber;

    const analysis = call.call_analysis ?? {};
    const custom = analysis.custom_analysis_data ?? {};

    let parsedQa: Record<string, string> = {};
    if (typeof custom.detailed_qa_json === 'string' && custom.detailed_qa_json.trim()) {
      try {
        parsedQa = JSON.parse(custom.detailed_qa_json);
      } catch {
        parsedQa = { raw_qa: custom.detailed_qa_json };
      }
    }

    let combinedAnswers: Record<string, string> = {
      ...parsedQa,
    };
    const structuredKeys = [
      'property_ownership',
      'property_type',
      'municipality_and_address',
      'monthly_electricity_and_gas_bill',
      'existing_systems',
      'needs_and_offer_interest',
      'interest_score',
      'project_timeline_and_decision',
      'preferred_survey_datetime',
      'customer_email',
      'whatsapp_consent',
      'do_not_call_requested',
    ];
    for (const k of structuredKeys) {
      if (custom[k] !== undefined && custom[k] !== null && custom[k] !== '') {
        combinedAnswers[k] = String(custom[k]);
      }
    }

    let languageUsed: LanguageCode = custom.language_used === 'en' ? 'en' : 'it';
    let outcome: CallRecord['outcome'] = custom.call_outcome || 'unknown';
    if (custom.do_not_call_requested === true) {
      outcome = 'dnc';
    } else if (call.disconnection_reason === 'dial_no_answer' || call.disconnection_reason === 'user_did_not_answer') {
      outcome = 'no_answer';
    }

    let saidYes =
      Boolean(custom.said_yes_to_project) ||
      outcome === 'visit_booked' ||
      outcome === 'interested_yes';
    let callSummary = analysis.call_summary || '';
    let geminiWhatsappOverride = '';
    let geminiScore: number | null =
      typeof custom.interest_score === 'number' ? custom.interest_score : null;

    const geminiKey = process.env.GEMINI_API_KEY || '';
    if (geminiKey && (event === 'call_analyzed' || event === 'call_ended') && call.transcript) {
      try {
        const gRes = await analyzeCallTranscriptWithGemini({
          apiKey: geminiKey,
          transcript: String(call.transcript),
          leadName: call.retell_llm_dynamic_variables?.lead_name || clientPhone,
          phone: clientPhone,
          direction,
        });
        combinedAnswers = { ...combinedAnswers, ...gRes.answers };
        languageUsed = gRes.languageUsed || languageUsed;
        if (outcome === 'unknown') outcome = gRes.outcome;
        saidYes = saidYes || gRes.saidYes;
        if (gRes.summary) callSummary = gRes.summary;
        if (typeof gRes.interestScore === 'number') geminiScore = gRes.interestScore;
        if (gRes.personalizedWhatsappMessage) geminiWhatsappOverride = gRes.personalizedWhatsappMessage;
      } catch (gErr) {
        console.warn('Gemini webhook analysis skipped:', gErr);
      }
    }

    const startMs = Number(call.start_timestamp ?? Date.now());
    const endMs = Number(call.end_timestamp ?? Date.now());
    const durationSeconds = Math.max(0, Math.round((endMs - startMs) / 1000));

    const sbUrl = process.env.SUPABASE_URL;
    const sbKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    const creds = sbUrl && sbKey ? { url: sbUrl, key: sbKey } : null;

    let existingLead: Lead | null = null;
    if (creds && clientPhone) {
      existingLead = await supabaseFindLeadByPhone(creds, clientPhone);
    }

    const leadName =
      existingLead?.name ||
      call.retell_llm_dynamic_variables?.lead_name ||
      `Cliente ${clientPhone.slice(-4)}`;

    let whatsappDispatched = false;
    let emailDispatched = false;

    // Auto-send WhatsApp & Email follow-up if client said YES (and only once on call_analyzed / call_ended)
    if (
      (event === 'call_analyzed' || event === 'call_ended') &&
      saidYes &&
      outcome !== 'dnc' &&
      clientPhone
    ) {
      const draft = buildClientFollowupDraft({
        leadName,
        language: languageUsed,
        outcome,
        projectInterest: existingLead?.projectInterest || 'Fotovoltaico + Accumulo',
        surveyDatetime: custom.preferred_survey_datetime || null,
        address: custom.municipality_and_address || existingLead?.address || '',
        summary: callSummary,
      });
      const finalWaBody = geminiWhatsappOverride || draft.whatsappText;

      const waPhoneId = process.env.WHATSAPP_PHONE_NUMBER_ID || '';
      const waToken = process.env.WHATSAPP_ACCESS_TOKEN || '';

      if (waPhoneId && waToken) {
        const waRes = await sendWhatsAppCloudApi({
          phoneNumberId: waPhoneId,
          accessToken: waToken,
          toPhone: clientPhone,
          textBody: finalWaBody,
        });
        whatsappDispatched = waRes.ok;

        if (creds) {
          await supabaseInsertFollowupLog(creds, {
            id: `wa_${Date.now()}`,
            leadId: existingLead?.id ?? null,
            callId: retellCallId,
            phone: clientPhone,
            language: languageUsed,
            messageBody: finalWaBody,
            channel: 'whatsapp_cloud_api',
            status: waRes.ok ? 'sent' : 'failed',
            externalMessageId: waRes.messageId ?? null,
            createdAt: new Date().toISOString(),
          });
        }

        // Also alert the owner on +39 351 060 9144 when a client says YES
        const ownerAlert = `Nuovo cliente interessato (${languageUsed.toUpperCase()}): ${leadName} (${clientPhone}). Esito: ${outcome}. Appuntamento: ${custom.preferred_survey_datetime || 'Da concordare'}.`;
        await sendWhatsAppCloudApi({
          phoneNumberId: waPhoneId,
          accessToken: waToken,
          toPhone: TF_ENERGY_COMPANY.primaryReceivingNumberE164,
          textBody: ownerAlert,
        });
      }

      const recipientEmail = custom.customer_email || existingLead?.email || '';
      const smtpWebhook = process.env.SMTP_WEBHOOK_URL || '';
      if (recipientEmail && smtpWebhook) {
        const mailRes = await dispatchEmailWebhook({
          webhookUrl: smtpWebhook,
          toEmail: recipientEmail,
          subject: draft.emailSubject,
          textBody: draft.emailText,
        });
        emailDispatched = mailRes.ok;
      }
    }

    const callRecord: CallRecord = {
      id: retellCallId,
      retellCallId,
      leadId: existingLead?.id ?? call.metadata?.lead_id ?? null,
      leadName,
      phone: clientPhone,
      direction,
      fromNumber,
      toNumber,
      languageUsed,
      voiceId: call.agent_id || '11labs-Giulia',
      voiceGender: 'female',
      status: event === 'call_started' ? 'in_progress' : 'completed',
      outcome,
      saidYes,
      durationSeconds,
      summary: callSummary,
      transcript: call.transcript || '',
      recordingUrl: call.recording_url || null,
      answers: combinedAnswers,
      whatsappDispatched,
      emailDispatched,
      startedAt: new Date(startMs).toISOString(),
      endedAt: event === 'call_started' ? null : new Date(endMs).toISOString(),
    };

    if (creds) {
      await supabaseUpsertCall(creds, callRecord);
      const now = new Date().toISOString();
      const updatedLead: Lead = {
        id: existingLead?.id || `lead_${clientPhone.replace(/\D/g, '')}`,
        name: leadName,
        phone: clientPhone,
        email: custom.customer_email || existingLead?.email || '',
        city: existingLead?.city || '',
        address: custom.municipality_and_address || existingLead?.address || '',
        projectInterest: existingLead?.projectInterest || 'Fotovoltaico + Accumulo',
        source: existingLead?.source || (direction === 'inbound' ? 'Inbound +39 351 060 9144' : 'Retell AI'),
        preferredLanguage: languageUsed,
        status: mapOutcomeToLeadStatus(outcome),
        attempts: existingLead ? existingLead.attempts : 1,
        lastAttemptAt: now,
        callbackAt: existingLead?.callbackAt ?? null,
        visitDatetime: custom.preferred_survey_datetime || existingLead?.visitDatetime || null,
        interestScore:
          geminiScore ?? existingLead?.interestScore ?? null,
        whatsappSent: Boolean(existingLead?.whatsappSent || whatsappDispatched),
        emailSent: Boolean(existingLead?.emailSent || emailDispatched),
        notes: callSummary || existingLead?.notes || '',
        createdAt: existingLead?.createdAt || now,
        updatedAt: now,
        syncedToCloud: true,
      };
      await supabaseUpsertLeads(creds, [updatedLead]);
      if (event === 'call_analyzed' || event === 'call_ended') {
        await supabaseUpsertMessage(creds, {
          id: `call_msg_${retellCallId}`,
          leadId: updatedLead.id,
          leadName,
          channel: 'call',
          direction,
          sender: direction === 'inbound' ? clientPhone : fromNumber,
          recipient: direction === 'inbound' ? toNumber : clientPhone,
          subject: `Retell AI Call (${outcome})`,
          body: callSummary || `AI Voice call handled (${durationSeconds}s) — Outcome: ${outcome}.`,
          language: languageUsed,
          aiHandled: true,
          aiIntent: outcome,
          actionsTaken: [
            `${Object.keys(combinedAnswers).length} Q&A saved`,
            ...(whatsappDispatched ? ['WhatsApp Auto-Sent'] : []),
            ...(emailDispatched ? ['Email Auto-Sent'] : []),
          ],
          status: 'replied',
          createdAt: now,
        });
      }
    }

    // Missed / no-answer calls automatically open a two-way WhatsApp AI Chatbot thread
    if (
      (event === 'call_analyzed' || event === 'call_ended') &&
      outcome === 'no_answer' &&
      clientPhone
    ) {
      const waPhoneId = process.env.WHATSAPP_PHONE_NUMBER_ID || '';
      const waToken = process.env.WHATSAPP_ACCESS_TOKEN || '';
      if (waPhoneId && waToken) {
        const missedMsg =
          languageUsed === 'en'
            ? `Hello ${leadName}, Giulia from TF ENERGY SRL just tried calling you from ${TF_ENERGY_COMPANY.primaryReceivingNumber}. Simply reply here on WhatsApp if you'd like solar savings info or a free survey!`
            : `Buongiorno ${leadName}, sono Giulia di TF ENERGY SRL (${TF_ENERGY_COMPANY.primaryReceivingNumber}). Ho provato a contattarla poco fa: mi risponda pure qui su WhatsApp per info sul Fotovoltaico da €99/mese o per fissare un sopralluogo gratuito!`;
        await sendWhatsAppCloudApi({
          phoneNumberId: waPhoneId,
          accessToken: waToken,
          toPhone: clientPhone,
          textBody: missedMsg,
        });
      }
    }

    return Response.json({
      ok: true,
      event,
      retellCallId,
      saidYes,
      whatsappDispatched,
      emailDispatched,
    });
  } catch (error) {
    return Response.json(
      { ok: false, error: error instanceof Error ? error.message : 'Webhook failed' },
      { status: 500 }
    );
  }
}
