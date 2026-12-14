import { supabaseInsertFollowupLog } from '@/server/supabase-rest';
import {
  buildClientFollowupDraft,
  dispatchEmailWebhook,
  sendWhatsAppCloudApi,
} from '@/server/whatsapp';
import type { LanguageCode } from '@/types/crm';

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      toPhone: string;
      toEmail?: string;
      leadId?: string | null;
      leadName: string;
      language?: LanguageCode;
      outcome?: string;
      projectInterest?: string;
      surveyDatetime?: string | null;
      address?: string;
      summary?: string;
      customMessage?: string;
      phoneNumberId?: string;
      accessToken?: string;
      templateName?: string;
      smtpWebhookUrl?: string;
      supabaseUrl?: string;
      supabaseKey?: string;
    };

    const lang: LanguageCode = body.language === 'en' ? 'en' : 'it';
    const draft = buildClientFollowupDraft({
      leadName: body.leadName,
      language: lang,
      outcome: body.outcome || 'interested_yes',
      projectInterest: body.projectInterest,
      surveyDatetime: body.surveyDatetime,
      address: body.address,
      summary: body.summary,
    });

    const textBody = body.customMessage?.trim() || draft.whatsappText;
    const phoneNumberId = body.phoneNumberId || process.env.WHATSAPP_PHONE_NUMBER_ID || '';
    const accessToken = body.accessToken || process.env.WHATSAPP_ACCESS_TOKEN || '';

    const waResult = await sendWhatsAppCloudApi({
      phoneNumberId,
      accessToken,
      toPhone: body.toPhone,
      textBody,
      templateName: body.templateName,
      templateLang: lang,
    });

    let emailSent = false;
    const smtpUrl = body.smtpWebhookUrl || process.env.SMTP_WEBHOOK_URL || '';
    if (body.toEmail && smtpUrl) {
      const emailRes = await dispatchEmailWebhook({
        webhookUrl: smtpUrl,
        toEmail: body.toEmail,
        subject: draft.emailSubject,
        textBody: draft.emailText,
      });
      emailSent = emailRes.ok;
    }

    const sbUrl = body.supabaseUrl || process.env.SUPABASE_URL;
    const sbKey = body.supabaseKey || process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (sbUrl && sbKey) {
      await supabaseInsertFollowupLog(
        { url: sbUrl, key: sbKey },
        {
          id: `wa_${Date.now()}`,
          leadId: body.leadId ?? null,
          callId: null,
          phone: body.toPhone,
          language: lang,
          messageBody: textBody,
          channel: 'whatsapp_cloud_api',
          status: waResult.ok ? 'sent' : 'failed',
          externalMessageId: waResult.messageId ?? null,
          createdAt: new Date().toISOString(),
        }
      );
    }

    return Response.json({
      ok: waResult.ok,
      messageId: waResult.messageId,
      emailSent,
      draft,
      error: waResult.error,
    });
  } catch (error) {
    return Response.json(
      { ok: false, error: error instanceof Error ? error.message : 'WhatsApp send failed' },
      { status: 400 }
    );
  }
}
