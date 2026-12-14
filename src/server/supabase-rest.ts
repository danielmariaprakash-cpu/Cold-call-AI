import type {
  CallRecord,
  ChatbotMessage,
  Lead,
  SecureUserProfile,
  WhatsAppLog,
} from '@/types/crm';

export interface SupabaseCreds {
  url: string;
  key: string;
}

function makeHeaders(key: string, extra?: Record<string, string>) {
  return {
    apikey: key,
    Authorization: `Bearer ${key}`,
    'Content-Type': 'application/json',
    ...extra,
  };
}

export async function supabaseFetchLeads(creds: SupabaseCreds): Promise<Lead[]> {
  const res = await fetch(`${creds.url}/rest/v1/leads?select=*&order=updated_at.desc`, {
    headers: makeHeaders(creds.key),
  });
  if (!res.ok) throw new Error(`Supabase fetch leads failed (${res.status})`);
  const rows = (await res.json()) as Array<Record<string, any>>;
  return rows.map((r) => ({
    id: r.id,
    name: r.name ?? '',
    phone: r.phone,
    email: r.email ?? '',
    city: r.city ?? '',
    address: r.address ?? '',
    projectInterest: r.project_interest ?? 'Fotovoltaico + Accumulo',
    source: r.source ?? 'Cloud',
    preferredLanguage: r.preferred_language === 'en' ? 'en' : 'it',
    status: r.status ?? 'new',
    attempts: r.attempts ?? 0,
    lastAttemptAt: r.last_attempt_at ?? null,
    callbackAt: r.callback_at ?? null,
    visitDatetime: r.visit_datetime ?? null,
    interestScore: r.interest_score ?? null,
    whatsappSent: Boolean(r.whatsapp_sent),
    emailSent: Boolean(r.email_sent),
    notes: r.notes ?? '',
    createdAt: r.created_at ?? new Date().toISOString(),
    updatedAt: r.updated_at ?? new Date().toISOString(),
    syncedToCloud: true,
  }));
}

export async function supabaseUpsertLeads(creds: SupabaseCreds, leads: Lead[]): Promise<void> {
  if (leads.length === 0) return;
  const payload = leads.map((l) => ({
    name: l.name,
    phone: l.phone,
    email: l.email,
    city: l.city,
    address: l.address,
    project_interest: l.projectInterest,
    source: l.source,
    preferred_language: l.preferredLanguage,
    status: l.status,
    attempts: l.attempts,
    last_attempt_at: l.lastAttemptAt,
    callback_at: l.callbackAt,
    visit_datetime: l.visitDatetime,
    interest_score: l.interestScore,
    whatsapp_sent: l.whatsappSent,
    email_sent: l.emailSent,
    notes: l.notes,
    updated_at: new Date().toISOString(),
  }));

  const res = await fetch(`${creds.url}/rest/v1/leads?on_conflict=phone`, {
    method: 'POST',
    headers: makeHeaders(creds.key, {
      Prefer: 'resolution=merge-duplicates,return=minimal',
    }),
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Supabase upsert leads failed (${res.status}): ${text}`);
  }
}

export async function supabaseFindLeadByPhone(
  creds: SupabaseCreds,
  phone: string
): Promise<Lead | null> {
  const encoded = encodeURIComponent(phone);
  const res = await fetch(`${creds.url}/rest/v1/leads?phone=eq.${encoded}&limit=1`, {
    headers: makeHeaders(creds.key),
  });
  if (!res.ok) return null;
  const rows = (await res.json()) as Array<Record<string, any>>;
  if (!rows[0]) return null;
  const r = rows[0];
  return {
    id: r.id,
    name: r.name ?? '',
    phone: r.phone,
    email: r.email ?? '',
    city: r.city ?? '',
    address: r.address ?? '',
    projectInterest: r.project_interest ?? 'Fotovoltaico + Accumulo',
    source: r.source ?? 'Cloud',
    preferredLanguage: r.preferred_language === 'en' ? 'en' : 'it',
    status: r.status ?? 'new',
    attempts: r.attempts ?? 0,
    lastAttemptAt: r.last_attempt_at ?? null,
    callbackAt: r.callback_at ?? null,
    visitDatetime: r.visit_datetime ?? null,
    interestScore: r.interest_score ?? null,
    whatsappSent: Boolean(r.whatsapp_sent),
    emailSent: Boolean(r.email_sent),
    notes: r.notes ?? '',
    createdAt: r.created_at,
    updatedAt: r.updated_at,
    syncedToCloud: true,
  };
}

export async function supabaseUpsertCall(creds: SupabaseCreds, call: CallRecord): Promise<void> {
  const res = await fetch(`${creds.url}/rest/v1/calls?on_conflict=retell_call_id`, {
    method: 'POST',
    headers: makeHeaders(creds.key, {
      Prefer: 'resolution=merge-duplicates,return=minimal',
    }),
    body: JSON.stringify({
      retell_call_id: call.retellCallId,
      lead_name: call.leadName,
      phone: call.phone,
      direction: call.direction,
      from_number: call.fromNumber,
      to_number: call.toNumber,
      language_used: call.languageUsed,
      voice_id: call.voiceId,
      voice_gender: call.voiceGender,
      status: call.status,
      outcome: call.outcome,
      said_yes: call.saidYes,
      duration_seconds: call.durationSeconds,
      summary: call.summary,
      transcript: call.transcript,
      recording_url: call.recordingUrl,
      answers: call.answers,
      whatsapp_dispatched: call.whatsappDispatched,
      email_dispatched: call.emailDispatched,
      started_at: call.startedAt,
      ended_at: call.endedAt,
    }),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Supabase upsert call failed (${res.status}): ${text}`);
  }
}

export async function supabaseFetchCalls(creds: SupabaseCreds): Promise<CallRecord[]> {
  const res = await fetch(`${creds.url}/rest/v1/calls?select=*&order=started_at.desc&limit=100`, {
    headers: makeHeaders(creds.key),
  });
  if (!res.ok) throw new Error(`Supabase fetch calls failed (${res.status})`);
  const rows = (await res.json()) as Array<Record<string, any>>;
  return rows.map((r) => ({
    id: r.id,
    retellCallId: r.retell_call_id,
    leadId: r.lead_id ?? null,
    leadName: r.lead_name ?? '',
    phone: r.phone,
    direction: r.direction === 'inbound' ? 'inbound' : 'outbound',
    fromNumber: r.from_number ?? '+393510609144',
    toNumber: r.to_number ?? r.phone,
    languageUsed: r.language_used === 'en' ? 'en' : 'it',
    voiceId: r.voice_id ?? '11labs-Giulia',
    voiceGender: 'female',
    status: r.status ?? 'completed',
    outcome: r.outcome ?? 'unknown',
    saidYes: Boolean(r.said_yes),
    durationSeconds: r.duration_seconds ?? 0,
    summary: r.summary ?? '',
    transcript: r.transcript ?? '',
    recordingUrl: r.recording_url ?? null,
    answers: r.answers ?? {},
    whatsappDispatched: Boolean(r.whatsapp_dispatched),
    emailDispatched: Boolean(r.email_dispatched),
    startedAt: r.started_at,
    endedAt: r.ended_at ?? null,
  }));
}

export async function supabaseInsertFollowupLog(
  creds: SupabaseCreds,
  log: WhatsAppLog
): Promise<void> {
  await fetch(`${creds.url}/rest/v1/followup_logs`, {
    method: 'POST',
    headers: makeHeaders(creds.key, { Prefer: 'return=minimal' }),
    body: JSON.stringify({
      phone: log.phone,
      language: log.language,
      channel: log.channel,
      message_body: log.messageBody,
      status: log.status,
      external_message_id: log.externalMessageId,
      created_at: log.createdAt,
    }),
  });
}

export async function supabaseUpsertProfile(
  creds: SupabaseCreds,
  profile: SecureUserProfile
): Promise<void> {
  const res = await fetch(`${creds.url}/rest/v1/user_profiles`, {
    method: 'POST',
    headers: makeHeaders(creds.key, { Prefer: 'return=minimal' }),
    body: JSON.stringify({
      full_name: profile.fullName,
      role: profile.role,
      company_name: profile.companyName,
      vat_number: profile.vatNumber,
      phone_number: profile.phoneNumber,
      email: profile.email,
      office_address: profile.officeAddress,
      avatar_storage_path: profile.avatarUri,
      document_storage_path: profile.documentUri,
      document_name: profile.documentName,
      updated_at: profile.updatedAt,
    }),
  });
  if (!res.ok) {
    const txt = await res.text();
    throw new Error(`Supabase profile sync failed (${res.status}): ${txt}`);
  }
}

export async function supabaseFetchMessages(creds: SupabaseCreds): Promise<ChatbotMessage[]> {
  const res = await fetch(
    `${creds.url}/rest/v1/omnichannel_messages?select=*&order=created_at.desc&limit=200`,
    { headers: makeHeaders(creds.key) }
  );
  if (!res.ok) return [];
  const rows = (await res.json()) as Array<Record<string, any>>;
  return rows.map((r) => ({
    id: String(r.id),
    leadId: r.lead_id ?? null,
    leadName: r.lead_name ?? '',
    channel: r.channel === 'email' ? 'email' : r.channel === 'call' ? 'call' : 'whatsapp',
    direction: r.direction === 'outbound' ? 'outbound' : 'inbound',
    sender: r.sender ?? '',
    recipient: r.recipient ?? '',
    subject: r.subject ?? '',
    body: r.body ?? '',
    language: r.language === 'en' ? 'en' : 'it',
    aiHandled: Boolean(r.ai_handled),
    aiIntent: r.ai_intent ?? 'general',
    actionsTaken: Array.isArray(r.actions_taken) ? r.actions_taken : [],
    status: r.status ?? 'delivered',
    createdAt: r.created_at ?? new Date().toISOString(),
  }));
}

export async function supabaseUpsertMessage(
  creds: SupabaseCreds,
  msg: ChatbotMessage
): Promise<void> {
  await fetch(`${creds.url}/rest/v1/omnichannel_messages`, {
    method: 'POST',
    headers: makeHeaders(creds.key, { Prefer: 'return=minimal' }),
    body: JSON.stringify({
      lead_name: msg.leadName,
      channel: msg.channel,
      direction: msg.direction,
      sender: msg.sender,
      recipient: msg.recipient,
      subject: msg.subject,
      body: msg.body,
      language: msg.language,
      ai_handled: msg.aiHandled,
      ai_intent: msg.aiIntent,
      actions_taken: msg.actionsTaken,
      status: msg.status,
      created_at: msg.createdAt,
    }),
  });
}

export async function supabaseUploadBinary(
  creds: SupabaseCreds,
  bucketPath: string,
  base64OrBlob: Uint8Array,
  contentType: string
): Promise<string> {
  const res = await fetch(`${creds.url}/storage/v1/object/secure-profiles/${bucketPath}`, {
    method: 'POST',
    headers: {
      apikey: creds.key,
      Authorization: `Bearer ${creds.key}`,
      'Content-Type': contentType,
      'x-upsert': 'true',
    },
    body: base64OrBlob as unknown as BodyInit,
  });
  if (!res.ok) {
    const txt = await res.text();
    throw new Error(`Storage upload failed (${res.status}): ${txt}`);
  }
  return `secure-profiles/${bucketPath}`;
}
