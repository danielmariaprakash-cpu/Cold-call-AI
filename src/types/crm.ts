export type LanguageCode = 'it' | 'en';

export type LeadStatus =
  | 'new'
  | 'calling'
  | 'no_answer'
  | 'interested'
  | 'visit_booked'
  | 'visit_confirmed'
  | 'callback'
  | 'not_interested'
  | 'dnc';

export interface Lead {
  id: string;
  name: string;
  phone: string; // E.164 e.g. +393471234567
  email: string;
  city: string; // Comune
  address: string;
  projectInterest: string; // e.g. Fotovoltaico + Accumulo, Climatizzatore, Caldaia
  source: string; // e.g. CSV Import, Meta Lead Ads, Inbound +393510609144
  preferredLanguage: LanguageCode;
  status: LeadStatus;
  attempts: number;
  lastAttemptAt: string | null;
  callbackAt: string | null;
  visitDatetime: string | null;
  interestScore: number | null; // 1-10
  whatsappSent: boolean;
  emailSent: boolean;
  notes: string;
  createdAt: string;
  updatedAt: string;
  syncedToCloud: boolean;
}

export interface QuestionAnswerItem {
  questionId: string; // e.g. "1.1", "2.1", ...
  section: string;
  questionIt: string;
  questionEn: string;
  answer: string;
}

export interface CallRecord {
  id: string;
  retellCallId: string;
  leadId: string | null;
  leadName: string;
  phone: string;
  direction: 'outbound' | 'inbound';
  fromNumber: string; // +393510609144
  toNumber: string;
  languageUsed: LanguageCode;
  voiceId: string;
  voiceGender: 'female';
  status: 'pending' | 'in_progress' | 'completed' | 'failed' | 'no_answer';
  outcome:
    | 'visit_booked'
    | 'interested_yes'
    | 'callback'
    | 'not_interested'
    | 'dnc'
    | 'no_answer'
    | 'unknown';
  saidYes: boolean;
  durationSeconds: number;
  summary: string;
  transcript: string;
  recordingUrl: string | null;
  answers: Record<string, string>; // keyed by questionId or structured field
  whatsappDispatched: boolean;
  emailDispatched: boolean;
  startedAt: string;
  endedAt: string | null;
}

export interface WhatsAppLog {
  id: string;
  leadId: string | null;
  callId: string | null;
  phone: string;
  language: LanguageCode;
  messageBody: string;
  channel: 'whatsapp_cloud_api' | 'whatsapp_deeplink' | 'email_followup';
  status: 'sent' | 'queued' | 'failed';
  externalMessageId: string | null;
  createdAt: string;
}

export type ChatbotChannel = 'whatsapp' | 'email' | 'call';

export interface ChatbotMessage {
  id: string;
  leadId: string | null;
  leadName: string;
  channel: ChatbotChannel;
  direction: 'inbound' | 'outbound';
  sender: string;
  recipient: string;
  subject: string;
  body: string;
  language: LanguageCode;
  aiHandled: boolean;
  aiIntent: string;
  actionsTaken: string[];
  status: 'delivered' | 'replied' | 'queued' | 'failed';
  createdAt: string;
}

export interface SecureUserProfile {
  fullName: string;
  role: string;
  companyName: string;
  vatNumber: string;
  phoneNumber: string; // +39 351 060 9144
  email: string;
  officeAddress: string;
  avatarUri: string | null;
  documentUri: string | null;
  documentName: string | null;
  biometricOrPinLock: boolean;
  cloudProfileUrl: string | null;
  updatedAt: string;
}

export interface AutomationConfig {
  retellApiKey: string;
  retellAgentId: string;
  retellLlmId: string;
  retellPhoneNumber: string; // +393510609144
  retellVoiceId: string; // Female voice ID
  retellVoiceName: string;
  autoCallingEnabled: boolean;
  callingWindowStartHour: number; // 9 (09:00 Europe/Rome)
  callingWindowEndHour: number; // 20 (20:00 Europe/Rome)
  maxAttemptsPerLead: number; // 3
  retryDelayMinutes: number; // 30
  csvAutoSyncUrl: string;
  csvSyncIntervalMinutes: number;
  whatsappPhoneNumberId: string;
  whatsappAccessToken: string;
  whatsappTemplateName: string;
  whatsappVerifyToken: string;
  cloudBackendUrl: string;
  supabaseUrl: string;
  supabaseAnonKey: string;
  webhookSecret: string;
  smtpWebhookUrl: string;
  geminiApiKey: string;
  geminiModel: string;
  geminiAutoManageEnabled: boolean;
  autonomousZeroHumanMode: boolean;
}

export interface GeminiMonitorReport {
  healthScore: number;
  statusLabel: 'optimal' | 'attention' | 'setup_needed';
  executiveSummary: string;
  anomaliesAndAlerts: string[];
  recommendedNextActions: Array<{
    actionType: 'call_lead' | 'send_whatsapp' | 'sync_csv' | 'configure_retell' | 'review_qa';
    title: string;
    detail: string;
    targetPhone?: string;
  }>;
  autoCallPriorityPhones: string[];
  answerToUser: string;
  generatedAt: string;
}

export interface RetellVoiceOption {
  voice_id: string;
  voice_name: string;
  provider: string;
  gender: string;
  accent?: string;
  age?: string;
  preview_audio_url?: string;
}
