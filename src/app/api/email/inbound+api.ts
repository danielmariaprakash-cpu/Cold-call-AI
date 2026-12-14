import { handleAutonomousClientInteraction } from '@/server/ai-chatbot';

/**
 * Autonomous Inbound Email AI Handler (POST)
 * Compatible with Resend Inbound, Mailgun, SendGrid Inbound Parse, Make, Zapier, or IMAP forwarders.
 * Automatically reads client emails, extracts survey/quote intent, replies via email + WhatsApp,
 * and schedules Retell AI voice calls without human input.
 */
export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      from?: string;
      senderEmail?: string;
      senderName?: string;
      name?: string;
      phone?: string;
      subject?: string;
      text?: string;
      html?: string;
      messageBody?: string;
    };

    const rawFrom = body.senderEmail || body.from || '';
    const emailMatch = rawFrom.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);
    const senderEmail = emailMatch ? emailMatch[0] : rawFrom;
    const senderName =
      body.senderName ||
      body.name ||
      (rawFrom.includes('<') ? rawFrom.split('<')[0].replace(/["']/g, '').trim() : '');

    const textContent =
      body.messageBody ||
      body.text ||
      (body.html ? body.html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim() : '');

    if (!textContent) {
      return Response.json({ ok: false, error: 'Email text/body is required' }, { status: 400 });
    }

    const result = await handleAutonomousClientInteraction({
      channel: 'email',
      senderName,
      senderEmail,
      senderPhone: body.phone,
      subject: body.subject || 'Richiesta Informazioni TF ENERGY SRL',
      messageBody: textContent,
    });

    return Response.json({ ok: true, result });
  } catch (error) {
    return Response.json(
      { ok: false, error: error instanceof Error ? error.message : 'Email inbound handler failed' },
      { status: 500 }
    );
  }
}
