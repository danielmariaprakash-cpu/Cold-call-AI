import { TF_ENERGY_COMPANY } from '@/constants/tf-energy-kb';
import { normalizePhoneE164 } from '@/server/csv-parser';
import { supabaseFindLeadByPhone } from '@/server/supabase-rest';

/**
 * Retell AI Inbound Call Webhook for +39 351 060 9144.
 * When a client calls or calls back +39 351 060 9144, Retell hits this endpoint
 * before answering so Giulia greets the caller by name in their preferred language.
 */
export async function POST(request: Request) {
  try {
    const payload = (await request.json()) as {
      event?: string;
      call_inbound?: {
        from_number?: string;
        to_number?: string;
        agent_id?: string;
      };
    };

    const fromRaw = payload.call_inbound?.from_number ?? '';
    const toRaw = payload.call_inbound?.to_number ?? TF_ENERGY_COMPANY.primaryReceivingNumberE164;
    const callerPhone = normalizePhoneE164(fromRaw);

    let leadName = 'Gentile Cliente';
    let leadCity = 'Veneto';
    let projectInterest = 'Fotovoltaico + Accumulo';
    let leadContext = `Inbound call received on ${toRaw}. Start in Italian, switch to English if caller speaks English.`;

    const sbUrl = process.env.SUPABASE_URL;
    const sbKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (sbUrl && sbKey && callerPhone) {
      const lead = await supabaseFindLeadByPhone({ url: sbUrl, key: sbKey }, callerPhone);
      if (lead) {
        leadName = lead.name || leadName;
        leadCity = lead.city || leadCity;
        projectInterest = lead.projectInterest || projectInterest;
        leadContext = `Returning client calling ${toRaw}. Name: ${lead.name}, City: ${lead.city}, Status: ${lead.status}, Language: ${lead.preferredLanguage}, Notes: ${lead.notes}`;
      }
    }

    return Response.json({
      call_inbound: {
        dynamic_variables: {
          lead_name: leadName,
          lead_city: leadCity,
          project_interest: projectInterest,
          lead_context: leadContext,
          receiving_number: TF_ENERGY_COMPANY.primaryReceivingNumber,
        },
        metadata: {
          inbound_receiving_number: toRaw,
          caller_phone: callerPhone,
        },
      },
    });
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : 'Inbound webhook error' },
      { status: 500 }
    );
  }
}
