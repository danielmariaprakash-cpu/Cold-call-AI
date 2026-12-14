import {
  type AutonomousChatbotInput,
  handleAutonomousClientInteraction,
} from '@/server/ai-chatbot';

/**
 * Unified Omnichannel Autonomous AI Chatbot Endpoint (POST)
 * Handles WhatsApp messages, Emails, and Call follow-ups end-to-end without human intervention.
 */
export async function POST(request: Request) {
  try {
    const body = (await request.json()) as AutonomousChatbotInput;
    if (!body.messageBody?.trim()) {
      return Response.json({ ok: false, error: 'messageBody is required' }, { status: 400 });
    }

    const result = await handleAutonomousClientInteraction({
      ...body,
      channel: body.channel || 'whatsapp',
    });

    return Response.json({ ok: true, result });
  } catch (error) {
    return Response.json(
      { ok: false, error: error instanceof Error ? error.message : 'Chatbot execution error' },
      { status: 500 }
    );
  }
}
