import * as SQLite from 'expo-sqlite';

import { buildDemoSeedData } from '@/services/seed-demo';
import type { CallRecord, ChatbotMessage, Lead, WhatsAppLog } from '@/types/crm';

const DB_NAME = 'tf_energy_crm.db';

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

async function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = (async () => {
      const db = await SQLite.openDatabaseAsync(DB_NAME);
      await db.execAsync(`
        PRAGMA journal_mode = WAL;
        CREATE TABLE IF NOT EXISTS leads (
          id TEXT PRIMARY KEY NOT NULL,
          name TEXT NOT NULL,
          phone TEXT UNIQUE NOT NULL,
          email TEXT NOT NULL DEFAULT '',
          city TEXT NOT NULL DEFAULT '',
          address TEXT NOT NULL DEFAULT '',
          project_interest TEXT NOT NULL DEFAULT 'Fotovoltaico + Accumulo',
          source TEXT NOT NULL DEFAULT 'CSV Import',
          preferred_language TEXT NOT NULL DEFAULT 'it',
          status TEXT NOT NULL DEFAULT 'new',
          attempts INTEGER NOT NULL DEFAULT 0,
          last_attempt_at TEXT,
          callback_at TEXT,
          visit_datetime TEXT,
          interest_score INTEGER,
          whatsapp_sent INTEGER NOT NULL DEFAULT 0,
          email_sent INTEGER NOT NULL DEFAULT 0,
          notes TEXT NOT NULL DEFAULT '',
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL,
          synced_to_cloud INTEGER NOT NULL DEFAULT 0
        );

        CREATE TABLE IF NOT EXISTS calls (
          id TEXT PRIMARY KEY NOT NULL,
          retell_call_id TEXT UNIQUE NOT NULL,
          lead_id TEXT,
          lead_name TEXT NOT NULL,
          phone TEXT NOT NULL,
          direction TEXT NOT NULL DEFAULT 'outbound',
          from_number TEXT NOT NULL,
          to_number TEXT NOT NULL,
          language_used TEXT NOT NULL DEFAULT 'it',
          voice_id TEXT NOT NULL DEFAULT '11labs-Giulia',
          voice_gender TEXT NOT NULL DEFAULT 'female',
          status TEXT NOT NULL DEFAULT 'completed',
          outcome TEXT NOT NULL DEFAULT 'unknown',
          said_yes INTEGER NOT NULL DEFAULT 0,
          duration_seconds INTEGER NOT NULL DEFAULT 0,
          summary TEXT NOT NULL DEFAULT '',
          transcript TEXT NOT NULL DEFAULT '',
          recording_url TEXT,
          answers_json TEXT NOT NULL DEFAULT '{}',
          whatsapp_dispatched INTEGER NOT NULL DEFAULT 0,
          email_dispatched INTEGER NOT NULL DEFAULT 0,
          started_at TEXT NOT NULL,
          ended_at TEXT
        );

        CREATE TABLE IF NOT EXISTS followup_logs (
          id TEXT PRIMARY KEY NOT NULL,
          lead_id TEXT,
          call_id TEXT,
          phone TEXT NOT NULL,
          language TEXT NOT NULL DEFAULT 'it',
          message_body TEXT NOT NULL,
          channel TEXT NOT NULL,
          status TEXT NOT NULL,
          external_message_id TEXT,
          created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS chatbot_messages (
          id TEXT PRIMARY KEY NOT NULL,
          lead_id TEXT,
          lead_name TEXT NOT NULL DEFAULT '',
          channel TEXT NOT NULL DEFAULT 'whatsapp',
          direction TEXT NOT NULL DEFAULT 'inbound',
          sender TEXT NOT NULL DEFAULT '',
          recipient TEXT NOT NULL DEFAULT '',
          subject TEXT NOT NULL DEFAULT '',
          body TEXT NOT NULL DEFAULT '',
          language TEXT NOT NULL DEFAULT 'it',
          ai_handled INTEGER NOT NULL DEFAULT 1,
          ai_intent TEXT NOT NULL DEFAULT 'general',
          actions_json TEXT NOT NULL DEFAULT '[]',
          status TEXT NOT NULL DEFAULT 'delivered',
          created_at TEXT NOT NULL
        );
      `);
      return db;
    })();
  }
  return dbPromise;
}

export async function getAllLeads(): Promise<Lead[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<Record<string, any>>(
    'SELECT * FROM leads ORDER BY updated_at DESC'
  );
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    phone: r.phone,
    email: r.email ?? '',
    city: r.city ?? '',
    address: r.address ?? '',
    projectInterest: r.project_interest ?? 'Fotovoltaico + Accumulo',
    source: r.source ?? 'CSV',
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
    syncedToCloud: Boolean(r.synced_to_cloud),
  }));
}

export async function upsertLeadsLocal(leads: Lead[]): Promise<void> {
  if (leads.length === 0) return;
  const db = await getDb();
  for (const l of leads) {
    await db.runAsync(
      `INSERT INTO leads (
        id, name, phone, email, city, address, project_interest, source,
        preferred_language, status, attempts, last_attempt_at, callback_at,
        visit_datetime, interest_score, whatsapp_sent, email_sent, notes,
        created_at, updated_at, synced_to_cloud
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(phone) DO UPDATE SET
        name = excluded.name,
        email = CASE WHEN excluded.email != '' THEN excluded.email ELSE leads.email END,
        city = CASE WHEN excluded.city != '' THEN excluded.city ELSE leads.city END,
        address = CASE WHEN excluded.address != '' THEN excluded.address ELSE leads.address END,
        project_interest = excluded.project_interest,
        preferred_language = excluded.preferred_language,
        status = excluded.status,
        attempts = excluded.attempts,
        last_attempt_at = excluded.last_attempt_at,
        callback_at = excluded.callback_at,
        visit_datetime = excluded.visit_datetime,
        interest_score = excluded.interest_score,
        whatsapp_sent = excluded.whatsapp_sent,
        email_sent = excluded.email_sent,
        notes = excluded.notes,
        updated_at = excluded.updated_at,
        synced_to_cloud = excluded.synced_to_cloud`,
      [
        l.id,
        l.name,
        l.phone,
        l.email,
        l.city,
        l.address,
        l.projectInterest,
        l.source,
        l.preferredLanguage,
        l.status,
        l.attempts,
        l.lastAttemptAt,
        l.callbackAt,
        l.visitDatetime,
        l.interestScore,
        l.whatsappSent ? 1 : 0,
        l.emailSent ? 1 : 0,
        l.notes,
        l.createdAt,
        l.updatedAt,
        l.syncedToCloud ? 1 : 0,
      ]
    );
  }
}

export async function getAllCalls(): Promise<CallRecord[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<Record<string, any>>(
    'SELECT * FROM calls ORDER BY started_at DESC'
  );
  return rows.map((r) => {
    let answers: Record<string, string> = {};
    try {
      answers = JSON.parse(r.answers_json || '{}');
    } catch {
      answers = {};
    }
    return {
      id: r.id,
      retellCallId: r.retell_call_id,
      leadId: r.lead_id ?? null,
      leadName: r.lead_name,
      phone: r.phone,
      direction: r.direction === 'inbound' ? 'inbound' : 'outbound',
      fromNumber: r.from_number,
      toNumber: r.to_number,
      languageUsed: r.language_used === 'en' ? 'en' : 'it',
      voiceId: r.voice_id,
      voiceGender: 'female',
      status: r.status,
      outcome: r.outcome,
      saidYes: Boolean(r.said_yes),
      durationSeconds: r.duration_seconds ?? 0,
      summary: r.summary ?? '',
      transcript: r.transcript ?? '',
      recordingUrl: r.recording_url ?? null,
      answers,
      whatsappDispatched: Boolean(r.whatsapp_dispatched),
      emailDispatched: Boolean(r.email_dispatched),
      startedAt: r.started_at,
      endedAt: r.ended_at ?? null,
    };
  });
}

export async function upsertCallsLocal(calls: CallRecord[]): Promise<void> {
  if (calls.length === 0) return;
  const db = await getDb();
  for (const c of calls) {
    await db.runAsync(
      `INSERT INTO calls (
        id, retell_call_id, lead_id, lead_name, phone, direction, from_number,
        to_number, language_used, voice_id, voice_gender, status, outcome,
        said_yes, duration_seconds, summary, transcript, recording_url,
        answers_json, whatsapp_dispatched, email_dispatched, started_at, ended_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(retell_call_id) DO UPDATE SET
        status = excluded.status,
        outcome = excluded.outcome,
        said_yes = excluded.said_yes,
        duration_seconds = excluded.duration_seconds,
        summary = excluded.summary,
        transcript = excluded.transcript,
        recording_url = excluded.recording_url,
        answers_json = excluded.answers_json,
        whatsapp_dispatched = excluded.whatsapp_dispatched,
        email_dispatched = excluded.email_dispatched,
        ended_at = excluded.ended_at`,
      [
        c.id,
        c.retellCallId,
        c.leadId,
        c.leadName,
        c.phone,
        c.direction,
        c.fromNumber,
        c.toNumber,
        c.languageUsed,
        c.voiceId,
        c.voiceGender,
        c.status,
        c.outcome,
        c.saidYes ? 1 : 0,
        c.durationSeconds,
        c.summary,
        c.transcript,
        c.recordingUrl,
        JSON.stringify(c.answers ?? {}),
        c.whatsappDispatched ? 1 : 0,
        c.emailDispatched ? 1 : 0,
        c.startedAt,
        c.endedAt,
      ]
    );
  }
}

export async function getAllFollowupLogs(): Promise<WhatsAppLog[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<Record<string, any>>(
    'SELECT * FROM followup_logs ORDER BY created_at DESC'
  );
  return rows.map((r) => ({
    id: r.id,
    leadId: r.lead_id ?? null,
    callId: r.call_id ?? null,
    phone: r.phone,
    language: r.language === 'en' ? 'en' : 'it',
    messageBody: r.message_body,
    channel: r.channel,
    status: r.status,
    externalMessageId: r.external_message_id ?? null,
    createdAt: r.created_at,
  }));
}

export async function insertFollowupLogLocal(log: WhatsAppLog): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    `INSERT OR REPLACE INTO followup_logs (
      id, lead_id, call_id, phone, language, message_body, channel, status, external_message_id, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      log.id,
      log.leadId,
      log.callId,
      log.phone,
      log.language,
      log.messageBody,
      log.channel,
      log.status,
      log.externalMessageId,
      log.createdAt,
    ]
  );
}

export async function getAllChatbotMessages(): Promise<ChatbotMessage[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<Record<string, any>>(
    'SELECT * FROM chatbot_messages ORDER BY created_at DESC'
  );
  return rows.map((r) => ({
    id: r.id,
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
    actionsTaken: JSON.parse(r.actions_json || '[]'),
    status: r.status ?? 'delivered',
    createdAt: r.created_at,
  }));
}

export async function insertChatbotMessagesLocal(msgs: ChatbotMessage[]): Promise<void> {
  if (msgs.length === 0) return;
  const db = await getDb();
  for (const m of msgs) {
    await db.runAsync(
      `INSERT OR REPLACE INTO chatbot_messages (
        id, lead_id, lead_name, channel, direction, sender, recipient, subject,
        body, language, ai_handled, ai_intent, actions_json, status, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        m.id,
        m.leadId,
        m.leadName,
        m.channel,
        m.direction,
        m.sender,
        m.recipient,
        m.subject,
        m.body,
        m.language,
        m.aiHandled ? 1 : 0,
        m.aiIntent,
        JSON.stringify(m.actionsTaken ?? []),
        m.status,
        m.createdAt,
      ]
    );
  }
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
