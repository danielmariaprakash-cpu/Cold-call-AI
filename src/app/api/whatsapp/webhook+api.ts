import { handleAutonomousClientInteraction } from '@/server/ai-chatbot';

/**
 * Meta WhatsApp Cloud API Webhook Verification (GET)
 * Point Meta Webhook Callback URL to: https://im-cold-call-agent.vercel.app/api/whatsapp/webhook
 */
export function GET(request: Request) {
  const url = new URL(request.url);
  const mode = url.searchParams.get('hub.mode');
  const token = url.searchParams.get('hub.verify_token');
  const challenge = url.searchParams.get('hub.challenge');

  const expectedToken = process.env.WHATSAPP_VERIFY_TOKEN || 'tf_energy_ai_webhook';
  if (mode === 'subscribe' && token === expectedToken && challenge) {
    return new Response(challenge, { status: 200 });
  }

  return Response.json(
    { ok: true, endpoint: 'WhatsApp Autonomous AI Chatbot Webhook ready' },
    { status: mode ? 403 : 200 }
  );
}

/**
 * Meta WhatsApp Cloud API Inbound Message Webhook (POST)
 * Handles every incoming WhatsApp message automatically with zero human intervention:
 * replies in Italian (or English if client speaks English), books surveys, updates leads,
 * emails quotes, and can trigger instant Retell AI voice calls.
 */
export async function POST(request: Request) {
  try {
    const payload = (await request.json()) as {
      entry?: Array<{
        changes?: Array<{
          value?: {
            contacts?: Array<{ wa_id?: string; profile?: { name?: string } }>;
            messages?: Array<{
              from?: string;
              type?: string;
              text?: { body?: string };
              button?: { text?: string };
              interactive?: { button_reply?: { title?: string }; list_reply?: { title?: string } };
            }>;
          };
        }>;
      }>;
      // Also accept direct simplified webhook payload for Make/Zapier/testing
      from?: string;
      name?: string;
      message?: string;
    };

    const handled = [];

    if (payload.message && payload.from) {
      const res = await handleAutonomousClientInteraction({
        channel: 'whatsapp',
        senderName: payload.name,
        senderPhone: payload.from,
        messageBody: payload.message,
      });
      handled.push(res);
      return Response.json({ ok: true, autonomousHandled: handled.length, results: handled });
    }

    for (const entry of payload.entry ?? []) {
      for (const change of entry.changes ?? []) {
        const val = change.value;
        const contactName = val?.contacts?.[0]?.profile?.name;
        for (const msg of val?.messages ?? []) {
          const text =
            msg.text?.body ||
            msg.button?.text ||
            msg.interactive?.button_reply?.title ||
            msg.interactive?.list_reply?.title ||
            '';
          if (!text || !msg.from) continue;
          const res = await handleAutonomousClientInteraction({
            channel: 'whatsapp',
            senderName: contactName,
            senderPhone: msg.from,
            messageBody: text,
          });
          handled.push(res);
        }
      }
    }

    return Response.json({ ok: true, autonomousHandled: handled.length, results: handled });
  } catch (error) {
    return Response.json(
      { ok: false, error: error instanceof Error ? error.message : 'WhatsApp webhook error' },
      { status: 500 }
    );
  }
}
