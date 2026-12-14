import { RETELL_DEFAULTS, TF_ENERGY_COMPANY } from '@/constants/tf-energy-kb';
import { getRomeTimeInfo, isWithinCallingWindow } from '@/server/rome-time';

export function GET() {
  const rome = getRomeTimeInfo();
  return Response.json({
    ok: true,
    service: 'TF ENERGY SRL Cold Caller API',
    receivingNumber: TF_ENERGY_COMPANY.primaryReceivingNumber,
    retellAgentId: process.env.RETELL_AGENT_ID || RETELL_DEFAULTS.agentId,
    retellLlmId: process.env.RETELL_LLM_ID || RETELL_DEFAULTS.llmId,
    autonomousZeroHumanMode: true,
    chatbotEndpoints: {
      whatsappWebhook: '/api/whatsapp/webhook',
      emailInbound: '/api/email/inbound',
      unifiedChatbot: '/api/chatbot/respond',
      cronAutoPilot: '/api/cron/auto-call',
    },
    romeTime: rome.isoRome,
    withinCallingWindow: isWithinCallingWindow(9, 20),
    supabaseConfigured: Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY),
    retellConfigured: Boolean(process.env.RETELL_API_KEY),
    whatsappConfigured: Boolean(
      process.env.WHATSAPP_PHONE_NUMBER_ID && process.env.WHATSAPP_ACCESS_TOKEN
    ),
  });
}
