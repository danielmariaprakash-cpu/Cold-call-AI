import { TF_ENERGY_COMPANY } from '@/constants/tf-energy-kb';
import type { LanguageCode } from '@/types/crm';

export interface FollowupDraft {
  whatsappText: string;
  emailSubject: string;
  emailText: string;
}

export function buildClientFollowupDraft(params: {
  leadName: string;
  language: LanguageCode;
  outcome: string;
  projectInterest?: string;
  surveyDatetime?: string | null;
  address?: string;
  summary?: string;
}): FollowupDraft {
  const {
    leadName,
    language,
    outcome,
    projectInterest = 'Fotovoltaico + Accumulo',
    surveyDatetime,
    address,
    summary,
  } = params;

  const name = leadName || (language === 'en' ? 'Customer' : 'Gentile Cliente');

  if (language === 'en') {
    const surveyLine = surveyDatetime
      ? `Confirmed appointment / callback: ${surveyDatetime}${address ? ` at ${address}` : ''}.`
      : 'Our TF ENERGY technical advisor will contact you within 24 hours with a tailored no-obligation quote.';

    const whatsappText = [
      `Hello ${name}, thank you for speaking with TF ENERGY SRL!`,
      `Project interest: ${projectInterest}.`,
      surveyLine,
      `Key highlights: Photovoltaic + Storage from €99/month (120 instalments, VAT incl.), 30-year panel warranty, 50%/36% tax deductions, or Air Conditioning from €19/month.`,
      `Reply here on WhatsApp or call us on ${TF_ENERGY_COMPANY.primaryReceivingNumber} / ${TF_ENERGY_COMPANY.email}.`,
      `TF ENERGY SRL — Energia. Innovazione. Futuro.`,
    ].join('\n\n');

    const emailSubject =
      outcome === 'visit_booked'
        ? `TF ENERGY SRL — Your Free Site Survey Confirmation`
        : `TF ENERGY SRL — Solar & Energy Quote Summary`;

    const emailText = `${whatsappText}\n\n${summary ? `Call summary:\n${summary}\n\n` : ''}Registered Office: ${TF_ENERGY_COMPANY.offices.registered}\nWebsite: ${TF_ENERGY_COMPANY.website}`;

    return { whatsappText, emailSubject, emailText };
  }

  const surveyLineIt = surveyDatetime
    ? `Appuntamento / ricontatto confermato: ${surveyDatetime}${address ? ` presso ${address}` : ''}.`
    : 'Un nostro consulente tecnico TF ENERGY la contatterà entro 24 ore con un preventivo su misura senza impegno.';

  const whatsappText = [
    `Buongiorno ${name}, grazie per aver parlato con TF ENERGY SRL!`,
    `Progetto di interesse: ${projectInterest}.`,
    surveyLineIt,
    `Riepilogo offerta: Fotovoltaico + Accumulo da €99/mese (120 rate, IVA inclusa), garanzia pannelli fino a 30 anni, detrazioni fiscali 50%/36%, oppure Climatizzatore da €19/mese. Servizio tutto incluso (sopralluogo, installazione, pratiche ENEA).`,
    `Per qualsiasi domanda può risponderci su WhatsApp o chiamarci al ${TF_ENERGY_COMPANY.primaryReceivingNumber} / ${TF_ENERGY_COMPANY.email}.`,
    `TF ENERGY SRL — Energia. Innovazione. Futuro.`,
  ].join('\n\n');

  const emailSubject =
    outcome === 'visit_booked'
      ? `TF ENERGY SRL — Conferma Sopralluogo Gratuito`
      : `TF ENERGY SRL — Riepilogo Offerta Fotovoltaico ed Efficienza Energetica`;

  const emailText = `${whatsappText}\n\n${summary ? `Riepilogo chiamata:\n${summary}\n\n` : ''}Sede Legale: ${TF_ENERGY_COMPANY.offices.registered}\nSito web: ${TF_ENERGY_COMPANY.website}`;

  return { whatsappText, emailSubject, emailText };
}

export async function sendWhatsAppCloudApi(params: {
  phoneNumberId: string;
  accessToken: string;
  toPhone: string;
  textBody: string;
  templateName?: string;
  templateLang?: string;
  templateParams?: string[];
}): Promise<{ ok: boolean; messageId?: string; error?: string }> {
  const { phoneNumberId, accessToken, toPhone, textBody, templateName, templateLang, templateParams } = params;
  if (!phoneNumberId || !accessToken) {
    return { ok: false, error: 'WhatsApp Cloud API credentials not configured' };
  }

  const cleanTo = toPhone.replace(/\D/g, '');
  const endpoint = `https://graph.facebook.com/v21.0/${phoneNumberId}/messages`;

  // Try text message or approved template if provided
  const payload = templateName
    ? {
        messaging_product: 'whatsapp',
        to: cleanTo,
        type: 'template',
        template: {
          name: templateName,
          language: { code: templateLang || 'it' },
          components:
            templateParams && templateParams.length > 0
              ? [
                  {
                    type: 'body',
                    parameters: templateParams.map((p) => ({ type: 'text', text: p })),
                  },
                ]
              : undefined,
        },
      }
    : {
        messaging_product: 'whatsapp',
        to: cleanTo,
        type: 'text',
        text: { preview_url: false, body: textBody },
      };

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  const data = (await response.json().catch(() => ({}))) as {
    messages?: Array<{ id: string }>;
    error?: { message?: string };
  };

  if (!response.ok) {
    return {
      ok: false,
      error: data.error?.message || `WhatsApp API error ${response.status}`,
    };
  }

  return {
    ok: true,
    messageId: data.messages?.[0]?.id,
  };
}

export async function dispatchEmailWebhook(params: {
  webhookUrl: string;
  toEmail: string;
  subject: string;
  textBody: string;
}): Promise<{ ok: boolean; error?: string }> {
  const { webhookUrl, toEmail, subject, textBody } = params;
  if (!webhookUrl || !toEmail) {
    return { ok: false, error: 'Email webhook URL or recipient email missing' };
  }

  const response = await fetch(webhookUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      to: toEmail,
      from: TF_ENERGY_COMPANY.email,
      subject,
      text: textBody,
    }),
  });

  if (!response.ok) {
    return { ok: false, error: `Email webhook returned ${response.status}` };
  }
  return { ok: true };
}
