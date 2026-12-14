import {
  RETELL_DEFAULTS,
  RETELL_DEFAULT_FEMALE_VOICES,
  TF_ENERGY_COMPANY,
  buildRetellPostCallAnalysisFields,
  buildRetellSystemPrompt,
} from '@/constants/tf-energy-kb';
import type { Lead, RetellVoiceOption } from '@/types/crm';

const RETELL_BASE = 'https://api.retellai.com';

export async function listRetellFemaleVoices(apiKey: string): Promise<RetellVoiceOption[]> {
  if (!apiKey) return RETELL_DEFAULT_FEMALE_VOICES;

  const response = await fetch(`${RETELL_BASE}/list-voices`, {
    headers: {
      Authorization: `Bearer ${apiKey}`,
    },
  });

  if (!response.ok) {
    throw new Error(`Retell list-voices failed (${response.status})`);
  }

  const allVoices = (await response.json()) as RetellVoiceOption[];
  const femaleVoices = allVoices.filter(
    (v) => (v.gender ?? '').toLowerCase() === 'female'
  );

  // Prioritize Italian / multilingual voices at the top
  femaleVoices.sort((a, b) => {
    const score = (v: RetellVoiceOption) => {
      const hay = `${v.voice_name} ${v.accent ?? ''} ${v.voice_id}`.toLowerCase();
      if (hay.includes('ital')) return 0;
      if (hay.includes('giulia') || hay.includes('bianca') || hay.includes('multi')) return 1;
      return 2;
    };
    return score(a) - score(b);
  });

  return femaleVoices.length > 0 ? femaleVoices : RETELL_DEFAULT_FEMALE_VOICES;
}

export async function provisionTfEnergyRetellAgent(params: {
  apiKey: string;
  voiceId: string;
  webhookUrl: string;
  inboundWebhookUrl?: string;
  phoneNumber?: string;
  existingAgentId?: string;
  existingLlmId?: string;
}): Promise<{ llmId: string; agentId: string; phoneLinked: boolean; warning?: string }> {
  const { apiKey, voiceId, webhookUrl, inboundWebhookUrl, phoneNumber, existingAgentId, existingLlmId } =
    params;
  if (!apiKey) {
    throw new Error('Retell API Key is required');
  }

  const headers = {
    Authorization: `Bearer ${apiKey}`,
    'Content-Type': 'application/json',
  };

  const targetLlmId = existingLlmId?.trim() || RETELL_DEFAULTS.llmId;
  const targetAgentId = existingAgentId?.trim() || RETELL_DEFAULTS.agentId;

  const llmPayload = {
    model: 'gpt-4.1',
    model_temperature: 0.35,
    start_speaker: 'agent',
    begin_message:
      "Buongiorno! Sono Giulia, l'assistente virtuale basata su intelligenza artificiale di TF ENERGY. Parlo con {{lead_name}}? (If you prefer English, just let me know!)",
    general_prompt: buildRetellSystemPrompt(),
    general_tools: [
      {
        type: 'end_call',
        name: 'end_call',
        description:
          'End the call politely when the conversation is complete or if the customer asks to stop / do not call.',
      },
    ],
  };

  // 1. Update existing Retell LLM when provided, or create a new one
  let llmId = targetLlmId;
  const llmRes = await fetch(
    llmId ? `${RETELL_BASE}/update-retell-llm/${encodeURIComponent(llmId)}` : `${RETELL_BASE}/create-retell-llm`,
    {
      method: llmId ? 'PATCH' : 'POST',
      headers,
      body: JSON.stringify(llmPayload),
    }
  );

  if (!llmRes.ok) {
    const errText = await llmRes.text();
    throw new Error(`Retell ${llmId ? 'update-retell-llm' : 'create-retell-llm'} failed (${llmRes.status}): ${errText}`);
  }

  const llmJson = (await llmRes.json()) as { llm_id?: string };
  llmId = llmJson.llm_id || llmId;

  const agentPayload = {
    agent_name: 'TF ENERGY - Giulia (IT/EN Female)',
    response_engine: {
      type: 'retell-llm',
      llm_id: llmId,
    },
    voice_id: voiceId || '11labs-Giulia',
    voice_temperature: 0.7,
    voice_speed: 1.0,
    language: 'multi',
    enable_backchannel: true,
    backchannel_frequency: 0.6,
    interruption_sensitivity: 0.75,
    webhook_url: webhookUrl || undefined,
    post_call_analysis_data: buildRetellPostCallAnalysisFields(),
    post_call_analysis_model: 'gpt-4.1-mini',
  };

  // 2. Update existing Retell Agent when provided, or create a new one
  let agentId = targetAgentId;
  const agentRes = await fetch(
    agentId ? `${RETELL_BASE}/update-agent/${encodeURIComponent(agentId)}` : `${RETELL_BASE}/create-agent`,
    {
      method: agentId ? 'PATCH' : 'POST',
      headers,
      body: JSON.stringify(agentPayload),
    }
  );

  if (!agentRes.ok) {
    const errText = await agentRes.text();
    throw new Error(`Retell ${agentId ? 'update-agent' : 'create-agent'} failed (${agentRes.status}): ${errText}`);
  }

  const agentJson = (await agentRes.json()) as { agent_id?: string };
  agentId = agentJson.agent_id || agentId;

  // 3. Optionally bind +39 351 060 9144 for both inbound and outbound calls
  let phoneLinked = false;
  let warning: string | undefined;
  const targetPhone = phoneNumber || TF_ENERGY_COMPANY.primaryReceivingNumberE164;

  if (targetPhone) {
    try {
      const encodedPhone = encodeURIComponent(targetPhone);
      const phoneRes = await fetch(`${RETELL_BASE}/update-phone-number/${encodedPhone}`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({
          inbound_agent_id: agentId,
          outbound_agent_id: agentId,
          inbound_webhook_url: inboundWebhookUrl || undefined,
          nickname: 'TF ENERGY +39 351 060 9144',
        }),
      });
      if (phoneRes.ok) {
        phoneLinked = true;
      } else {
        warning = `Agent updated, but ${targetPhone} must be imported/verified in Retell Telephony (SIP trunk) first (${phoneRes.status}).`;
      }
    } catch {
      warning = `Agent updated, could not auto-bind ${targetPhone} in Retell Telephony.`;
    }
  }

  return {
    llmId,
    agentId,
    phoneLinked,
    warning,
  };
}

export async function createRetellOutboundCall(params: {
  apiKey: string;
  agentId: string;
  fromNumber: string;
  lead: Pick<Lead, 'id' | 'name' | 'phone' | 'city' | 'projectInterest' | 'preferredLanguage' | 'notes'>;
}): Promise<{ call_id: string; call_status: string }> {
  const { apiKey, agentId, fromNumber, lead } = params;
  if (!apiKey) throw new Error('Retell API Key is missing');
  if (!agentId) throw new Error('Retell Agent ID is missing');

  const leadContext = [
    `Name: ${lead.name}`,
    lead.city ? `Municipality: ${lead.city}` : null,
    lead.projectInterest ? `Interest: ${lead.projectInterest}` : null,
    `Preferred starting language: ${lead.preferredLanguage === 'en' ? 'English (switch to Italian if customer speaks Italian)' : 'Italian first (switch to English if customer speaks English)'}`,
    lead.notes ? `Notes: ${lead.notes}` : null,
  ]
    .filter(Boolean)
    .join(' | ');

  const response = await fetch(`${RETELL_BASE}/v2/create-phone-call`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from_number: fromNumber || TF_ENERGY_COMPANY.primaryReceivingNumberE164,
      to_number: lead.phone,
      override_agent_id: agentId,
      metadata: {
        lead_id: lead.id,
        company: TF_ENERGY_COMPANY.legalName,
      },
      retell_llm_dynamic_variables: {
        lead_name: lead.name || 'Gentile Cliente',
        lead_city: lead.city || 'Veneto',
        project_interest: lead.projectInterest || 'Fotovoltaico + Accumulo',
        lead_context: leadContext,
      },
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Retell create-phone-call failed (${response.status}): ${errText}`);
  }

  return (await response.json()) as { call_id: string; call_status: string };
}
