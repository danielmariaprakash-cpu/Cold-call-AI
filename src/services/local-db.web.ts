import { buildDemoSeedData } from '@/services/seed-demo';
import type { CallRecord, ChatbotMessage, Lead, WhatsAppLog } from '@/types/crm';

const WEB_LEADS_KEY = 'tf_energy_web_leads_v1';
const WEB_CALLS_KEY = 'tf_energy_web_calls_v1';
const WEB_LOGS_KEY = 'tf_energy_web_logs_v1';
const WEB_CHATBOT_KEY = 'tf_energy_web_chatbot_v1';

export async function getAllLeads(): Promise<Lead[]> {
  try {
    if (typeof localStorage === 'undefined') return [];
    const raw = localStorage.getItem(WEB_LEADS_KEY);
    return raw ? (JSON.parse(raw) as Lead[]) : [];
  } catch {
    return [];
  }
}

export async function upsertLeadsLocal(leads: Lead[]): Promise<void> {
  if (leads.length === 0 || typeof localStorage === 'undefined') return;
  const existing = await getAllLeads();
  const map = new Map(existing.map((l) => [l.phone, l]));
  for (const l of leads) map.set(l.phone, l);
  localStorage.setItem(WEB_LEADS_KEY, JSON.stringify(Array.from(map.values())));
}

export async function getAllCalls(): Promise<CallRecord[]> {
  try {
    if (typeof localStorage === 'undefined') return [];
    const raw = localStorage.getItem(WEB_CALLS_KEY);
    return raw ? (JSON.parse(raw) as CallRecord[]) : [];
  } catch {
    return [];
  }
}

export async function upsertCallsLocal(calls: CallRecord[]): Promise<void> {
  if (calls.length === 0 || typeof localStorage === 'undefined') return;
  const existing = await getAllCalls();
  const map = new Map(existing.map((c) => [c.retellCallId, c]));
  for (const c of calls) map.set(c.retellCallId, c);
  localStorage.setItem(WEB_CALLS_KEY, JSON.stringify(Array.from(map.values())));
}

export async function getAllFollowupLogs(): Promise<WhatsAppLog[]> {
  try {
    if (typeof localStorage === 'undefined') return [];
    const raw = localStorage.getItem(WEB_LOGS_KEY);
    return raw ? (JSON.parse(raw) as WhatsAppLog[]) : [];
  } catch {
    return [];
  }
}

export async function insertFollowupLogLocal(log: WhatsAppLog): Promise<void> {
  if (typeof localStorage === 'undefined') return;
  const existing = await getAllFollowupLogs();
  localStorage.setItem(WEB_LOGS_KEY, JSON.stringify([log, ...existing]));
}

export async function getAllChatbotMessages(): Promise<ChatbotMessage[]> {
  try {
    if (typeof localStorage === 'undefined') return [];
    const raw = localStorage.getItem(WEB_CHATBOT_KEY);
    if (raw) return JSON.parse(raw) as ChatbotMessage[];
    const seed = buildDemoSeedData();
    localStorage.setItem(WEB_CHATBOT_KEY, JSON.stringify(seed.chatbotMessages));
    return seed.chatbotMessages;
  } catch {
    return [];
  }
}

export async function insertChatbotMessagesLocal(msgs: ChatbotMessage[]): Promise<void> {
  if (msgs.length === 0 || typeof localStorage === 'undefined') return;
  const existing = await getAllChatbotMessages();
  const map = new Map(existing.map((m) => [m.id, m]));
  for (const m of msgs) map.set(m.id, m);
  const merged = Array.from(map.values()).sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt)
  );
  localStorage.setItem(WEB_CHATBOT_KEY, JSON.stringify(merged));
}

export async function seedDemoDataIfEmpty(): Promise<boolean> {
  const existing = await getAllLeads();
  if (existing.length > 0) return false;
  const seed = buildDemoSeedData();
  await upsertLeadsLocal(seed.leads);
  await upsertCallsLocal(seed.calls);
  for (const log of seed.logs) {
    await insertFollowupLogLocal(log);
  }
  await insertChatbotMessagesLocal(seed.chatbotMessages);
  return true;
}
