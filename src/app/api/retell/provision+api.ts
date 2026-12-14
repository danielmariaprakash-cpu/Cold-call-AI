import { RETELL_DEFAULTS, TF_ENERGY_COMPANY } from '@/constants/tf-energy-kb';
import { provisionTfEnergyRetellAgent } from '@/server/retell';

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      apiKey?: string;
      voiceId?: string;
      webhookBaseUrl?: string;
      phoneNumber?: string;
      existingAgentId?: string;
      existingLlmId?: string;
    };

    const apiKey = body.apiKey || process.env.RETELL_API_KEY || '';
    const baseUrl = (body.webhookBaseUrl || process.env.PUBLIC_APP_URL || '').replace(/\/$/, '');
    const webhookUrl = baseUrl ? `${baseUrl}/api/retell/webhook` : '';
    const inboundWebhookUrl = baseUrl ? `${baseUrl}/api/retell/inbound` : '';

    const result = await provisionTfEnergyRetellAgent({
      apiKey,
      voiceId: body.voiceId || '11labs-Giulia',
      webhookUrl,
      inboundWebhookUrl,
      phoneNumber: body.phoneNumber || TF_ENERGY_COMPANY.primaryReceivingNumberE164,
      existingAgentId: body.existingAgentId || process.env.RETELL_AGENT_ID || RETELL_DEFAULTS.agentId,
      existingLlmId: body.existingLlmId || process.env.RETELL_LLM_ID || RETELL_DEFAULTS.llmId,
    });

    return Response.json({ ok: true, ...result });
  } catch (error) {
    return Response.json(
      {
        ok: false,
        error: error instanceof Error ? error.message : 'Failed to provision Retell agent',
      },
      { status: 400 }
    );
  }
}
