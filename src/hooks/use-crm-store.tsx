import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { Linking } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { File } from 'expo-file-system';

import { handleAutonomousClientInteraction } from '@/server/ai-chatbot';
import { RETELL_DEFAULT_FEMALE_VOICES, TF_ENERGY_COMPANY } from '@/constants/tf-energy-kb';
import { normalizePhoneE164 } from '@/server/csv-parser';
import {
  analyzeCallTranscriptWithGemini,
  runGeminiPipelineMonitor,
} from '@/server/gemini-orchestrator';
import {
  createRetellOutboundCall,
  listRetellFemaleVoices,
  provisionTfEnergyRetellAgent,
} from '@/server/retell';
import { isWithinCallingWindow } from '@/server/rome-time';
import {
  supabaseFetchCalls,
  supabaseFetchLeads,
  supabaseFetchMessages,
  supabaseInsertFollowupLog,
  supabaseUploadBinary,
  supabaseUpsertCall,
  supabaseUpsertLeads,
  supabaseUpsertMessage,
  supabaseUpsertProfile,
} from '@/server/supabase-rest';
import { buildClientFollowupDraft, sendWhatsAppCloudApi } from '@/server/whatsapp';
import { fetchAndParseCsvUrl, pickAndParseCsvFile } from '@/services/csv-service';
import {
  type ExcelPreviewData,
  exportAndShareExcel,
  saveExcelWorkbookInApp,
} from '@/services/excel-service';
import {
  getAllCalls,
  getAllChatbotMessages,
  getAllFollowupLogs,
  getAllLeads,
  insertChatbotMessagesLocal,
  insertFollowupLogLocal,
  seedDemoDataIfEmpty,
  upsertCallsLocal,
  upsertLeadsLocal,
} from '@/services/local-db';
import {
  DEFAULT_AUTOMATION_CONFIG,
  DEFAULT_USER_PROFILE,
  loadAutomationConfig,
  loadSecureUserProfile,
  saveAutomationConfig,
  saveFileToSecureVault,
  saveSecureUserProfile,
} from '@/services/secure-storage';
import type {
  AutomationConfig,
  CallRecord,
  ChatbotChannel,
  ChatbotMessage,
  GeminiMonitorReport,
  LanguageCode,
  Lead,
  LeadStatus,
  RetellVoiceOption,
  SecureUserProfile,
  WhatsAppLog,
} from '@/types/crm';

interface CrmContextValue {
  isHydrated: boolean;
  isBusy: boolean;
  statusBanner: string | null;
  errorMessage: string | null;
  leads: Lead[];
  calls: CallRecord[];
  followupLogs: WhatsAppLog[];
  chatbotMessages: ChatbotMessage[];
  config: AutomationConfig;
  profile: SecureUserProfile;
  excelMeta: ExcelPreviewData | null;
  femaleVoices: RetellVoiceOption[];
  geminiReport: GeminiMonitorReport | null;
  clearMessages: () => void;
  refreshAll: () => Promise<void>;
  importCsvFromPicker: () => Promise<number>;
  syncCsvFromUrl: (urlOverride?: string) => Promise<number>;
  addLead: (input: {
    name: string;
    phone: string;
    email?: string;
    city?: string;
    projectInterest?: string;
    preferredLanguage?: LanguageCode;
  }) => Promise<void>;
  updateLeadStatus: (leadId: string, status: LeadStatus) => Promise<void>;
  triggerAiCall: (lead: Lead) => Promise<void>;
  triggerAutoCallBatch: () => Promise<number>;
  simulateInboundOrTestCall: (params: {
    phone: string;
    name: string;
    language: LanguageCode;
    saidYes: boolean;
    direction: 'outbound' | 'inbound';
  }) => Promise<void>;
  sendWhatsAppFollowup: (lead: Lead, customMessage?: string) => Promise<void>;
  saveConfig: (next: AutomationConfig) => Promise<void>;
  saveProfile: (next: SecureUserProfile) => Promise<void>;
  uploadProfileAsset: (kind: 'avatar' | 'document') => Promise<void>;
  refreshFemaleVoices: () => Promise<void>;
  provisionRetellAgent: () => Promise<void>;
  exportExcel: () => Promise<void>;
  syncWithCloud: () => Promise<void>;
  runGeminiMonitor: (question?: string) => Promise<GeminiMonitorReport | null>;
  analyzeCallWithGemini: (call: CallRecord) => Promise<CallRecord | null>;
  sendAutonomousChatMessage: (input: {
    channel: ChatbotChannel;
    senderName: string;
    senderPhone?: string;
    senderEmail?: string;
    subject?: string;
    messageBody: string;
  }) => Promise<ChatbotMessage | null>;
}

const CrmContext = createContext<CrmContextValue | null>(null);

export function CrmProvider({ children }: { children: React.ReactNode }) {
  const [isHydrated, setIsHydrated] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [leads, setLeads] = useState<Lead[]>([]);
  const [calls, setCalls] = useState<CallRecord[]>([]);
  const [followupLogs, setFollowupLogs] = useState<WhatsAppLog[]>([]);
  const [chatbotMessages, setChatbotMessages] = useState<ChatbotMessage[]>([]);
  const [config, setConfig] = useState<AutomationConfig>(DEFAULT_AUTOMATION_CONFIG);
  const [profile, setProfile] = useState<SecureUserProfile>(DEFAULT_USER_PROFILE);
  const [excelMeta, setExcelMeta] = useState<ExcelPreviewData | null>(null);
  const [femaleVoices, setFemaleVoices] = useState<RetellVoiceOption[]>(
    RETELL_DEFAULT_FEMALE_VOICES
  );
  const [geminiReport, setGeminiReport] = useState<GeminiMonitorReport | null>(null);

  const clearMessages = useCallback(() => {
    setStatusBanner(null);
    setErrorMessage(null);
  }, []);

  const regenerateExcel = useCallback(
    async (
      nextLeads: Lead[],
      nextCalls: CallRecord[],
      nextLogs: WhatsAppLog[],
      nextMessages: ChatbotMessage[] = chatbotMessages
    ) => {
      try {
        const meta = await saveExcelWorkbookInApp(nextLeads, nextCalls, nextLogs, nextMessages);
        setExcelMeta(meta);
      } catch (e) {
        console.warn('Excel auto-save skipped:', e);
      }
    },
    [chatbotMessages]
  );

  const refreshAll = useCallback(async () => {
    setIsBusy(true);
    try {
      await seedDemoDataIfEmpty();
      const [loadedConfig, loadedProfile, localLeads, localCalls, localLogs, localChat] =
        await Promise.all([
          loadAutomationConfig(),
          loadSecureUserProfile(),
          getAllLeads(),
          getAllCalls(),
          getAllFollowupLogs(),
          getAllChatbotMessages(),
        ]);

      setConfig(loadedConfig);
      setProfile(loadedProfile);
      setLeads(localLeads);
      setCalls(localCalls);
      setFollowupLogs(localLogs);
      setChatbotMessages(localChat);
      await regenerateExcel(localLeads, localCalls, localLogs, localChat);

      if (loadedConfig.supabaseUrl && loadedConfig.supabaseAnonKey) {
        try {
          const creds = {
            url: loadedConfig.supabaseUrl,
            key: loadedConfig.supabaseAnonKey,
          };
          const [cloudLeads, cloudCalls, cloudMessages] = await Promise.all([
            supabaseFetchLeads(creds),
            supabaseFetchCalls(creds),
            supabaseFetchMessages(creds),
          ]);
          if (cloudLeads.length > 0) {
            await upsertLeadsLocal(cloudLeads);
            const mergedLeads = await getAllLeads();
            setLeads(mergedLeads);
          }
          if (cloudCalls.length > 0) {
            await upsertCallsLocal(cloudCalls);
            const mergedCalls = await getAllCalls();
            setCalls(mergedCalls);
          }
          if (cloudMessages.length > 0) {
            await insertChatbotMessagesLocal(cloudMessages);
            const mergedChat = await getAllChatbotMessages();
            setChatbotMessages(mergedChat);
          }
        } catch (cloudErr) {
          console.warn('Cloud refresh warning:', cloudErr);
        }
      }
    } catch (e) {
      setErrorMessage(e instanceof Error ? e.message : 'Failed to load local database');
    } finally {
      setIsHydrated(true);
      setIsBusy(false);
    }
  }, [regenerateExcel]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsHydrated(true);
    }, 2500);
    void refreshAll().finally(() => clearTimeout(timer));
    return () => clearTimeout(timer);
  }, [refreshAll]);

  const mergeImportedLeads = useCallback(
    async (imported: Lead[], label: string): Promise<number> => {
      if (imported.length === 0) return 0;
      const existingPhones = new Set(leads.map((l) => l.phone));
      const newOnes = imported.filter((l) => !existingPhones.has(l.phone));
      if (newOnes.length === 0) {
        setStatusBanner(`${label}: all ${imported.length} contacts already exist.`);
        return 0;
      }

      await upsertLeadsLocal(newOnes);
      if (config.supabaseUrl && config.supabaseAnonKey) {
        try {
          await supabaseUpsertLeads(
            { url: config.supabaseUrl, key: config.supabaseAnonKey },
            newOnes
          );
        } catch (e) {
          console.warn('Cloud push after CSV import failed:', e);
        }
      }

      const nextLeads = await getAllLeads();
      setLeads(nextLeads);
      await regenerateExcel(nextLeads, calls, followupLogs);
      setStatusBanner(`${label}: imported ${newOnes.length} new clients & updated Excel.`);
      return newOnes.length;
    },
    [calls, config.supabaseAnonKey, config.supabaseUrl, followupLogs, leads, regenerateExcel]
  );

  const importCsvFromPicker = useCallback(async () => {
    clearMessages();
    setIsBusy(true);
    try {
      const res = await pickAndParseCsvFile();
      if (!res) return 0;
      return await mergeImportedLeads(res.leads, res.fileName);
    } catch (e) {
      setErrorMessage(e instanceof Error ? e.message : 'CSV import failed');
      return 0;
    } finally {
      setIsBusy(false);
    }
  }, [clearMessages, mergeImportedLeads]);

  const syncCsvFromUrl = useCallback(
    async (urlOverride?: string) => {
      const targetUrl = (urlOverride ?? config.csvAutoSyncUrl).trim();
      if (!targetUrl) return 0;
      clearMessages();
      setIsBusy(true);
      try {
        const parsed = await fetchAndParseCsvUrl(targetUrl);
        return await mergeImportedLeads(parsed, 'CSV Auto-Sync');
      } catch (e) {
        setErrorMessage(e instanceof Error ? e.message : 'CSV URL sync failed');
        return 0;
      } finally {
        setIsBusy(false);
      }
    },
    [clearMessages, config.csvAutoSyncUrl, mergeImportedLeads]
  );

  const addLead = useCallback(
    async (input: {
      name: string;
      phone: string;
      email?: string;
      city?: string;
      projectInterest?: string;
      preferredLanguage?: LanguageCode;
    }) => {
      clearMessages();
      const phone = normalizePhoneE164(input.phone);
      if (!phone) {
        setErrorMessage('Valid phone number is required');
        return;
      }
      const now = new Date().toISOString();
      const lead: Lead = {
        id: `lead_${phone.replace(/\D/g, '')}`,
        name: input.name.trim() || `Cliente ${phone.slice(-4)}`,
        phone,
        email: input.email?.trim() ?? '',
        city: input.city?.trim() ?? '',
        address: '',
        projectInterest: input.projectInterest?.trim() || 'Fotovoltaico + Accumulo',
        source: 'Manual Entry',
        preferredLanguage: input.preferredLanguage ?? 'it',
        status: 'new',
        attempts: 0,
        lastAttemptAt: null,
        callbackAt: null,
        visitDatetime: null,
        interestScore: null,
        whatsappSent: false,
        emailSent: false,
        notes: '',
        createdAt: now,
        updatedAt: now,
        syncedToCloud: false,
      };
      await upsertLeadsLocal([lead]);
      if (config.supabaseUrl && config.supabaseAnonKey) {
        await supabaseUpsertLeads(
          { url: config.supabaseUrl, key: config.supabaseAnonKey },
          [lead]
        ).catch(() => {});
      }
      const nextLeads = await getAllLeads();
      setLeads(nextLeads);
      await regenerateExcel(nextLeads, calls, followupLogs);
      setStatusBanner(`Saved ${lead.name} (${lead.phone}) and updated Excel.`);
    },
    [calls, clearMessages, config.supabaseAnonKey, config.supabaseUrl, followupLogs, regenerateExcel]
  );

  const updateLeadStatus = useCallback(
    async (leadId: string, status: LeadStatus) => {
      const target = leads.find((l) => l.id === leadId);
      if (!target) return;
      const updated: Lead = {
        ...target,
        status,
        updatedAt: new Date().toISOString(),
      };
      await upsertLeadsLocal([updated]);
      if (config.supabaseUrl && config.supabaseAnonKey) {
        await supabaseUpsertLeads(
          { url: config.supabaseUrl, key: config.supabaseAnonKey },
          [updated]
        ).catch(() => {});
      }
      const nextLeads = await getAllLeads();
      setLeads(nextLeads);
      await regenerateExcel(nextLeads, calls, followupLogs);
    },
    [calls, config.supabaseAnonKey, config.supabaseUrl, followupLogs, leads, regenerateExcel]
  );

  const sendWhatsAppFollowup = useCallback(
    async (lead: Lead, customMessage?: string) => {
      clearMessages();
      setIsBusy(true);
      try {
        const draft = buildClientFollowupDraft({
          leadName: lead.name,
          language: lead.preferredLanguage,
          outcome: lead.status === 'visit_booked' ? 'visit_booked' : 'interested_yes',
          projectInterest: lead.projectInterest,
          surveyDatetime: lead.visitDatetime,
          address: lead.address || lead.city,
          summary: lead.notes,
        });
        const textBody = customMessage?.trim() || draft.whatsappText;
        let sentViaCloud = false;
        let externalId: string | null = null;

        if (config.whatsappPhoneNumberId && config.whatsappAccessToken) {
          const res = await sendWhatsAppCloudApi({
            phoneNumberId: config.whatsappPhoneNumberId,
            accessToken: config.whatsappAccessToken,
            toPhone: lead.phone,
            textBody,
            templateName: config.whatsappTemplateName || undefined,
            templateLang: lead.preferredLanguage,
          });
          if (!res.ok) {
            throw new Error(res.error || 'WhatsApp Cloud API send failed');
          }
          sentViaCloud = true;
          externalId = res.messageId ?? null;
        } else {
          // Fallback to native WhatsApp deep link so it works immediately without Business API keys
          const cleanDigits = lead.phone.replace(/\D/g, '');
          const waUrl = `https://wa.me/${cleanDigits}?text=${encodeURIComponent(textBody)}`;
          await Linking.openURL(waUrl);
        }

        const now = new Date().toISOString();
        const log: WhatsAppLog = {
          id: `wa_${Date.now()}`,
          leadId: lead.id,
          callId: null,
          phone: lead.phone,
          language: lead.preferredLanguage,
          messageBody: textBody,
          channel: sentViaCloud ? 'whatsapp_cloud_api' : 'whatsapp_deeplink',
          status: 'sent',
          externalMessageId: externalId,
          createdAt: now,
        };

        await insertFollowupLogLocal(log);
        const updatedLead: Lead = {
          ...lead,
          whatsappSent: true,
          updatedAt: now,
        };
        await upsertLeadsLocal([updatedLead]);

        if (config.supabaseUrl && config.supabaseAnonKey) {
          const creds = { url: config.supabaseUrl, key: config.supabaseAnonKey };
          await supabaseInsertFollowupLog(creds, log).catch(() => {});
          await supabaseUpsertLeads(creds, [updatedLead]).catch(() => {});
        }

        const [nextLeads, nextLogs] = await Promise.all([
          getAllLeads(),
          getAllFollowupLogs(),
        ]);
        setLeads(nextLeads);
        setFollowupLogs(nextLogs);
        await regenerateExcel(nextLeads, calls, nextLogs);
        setStatusBanner(
          sentViaCloud
            ? `WhatsApp follow-up sent via Cloud API to ${lead.name}.`
            : `Opened WhatsApp follow-up for ${lead.name} & logged in Excel.`
        );
      } catch (e) {
        setErrorMessage(e instanceof Error ? e.message : 'WhatsApp dispatch failed');
      } finally {
        setIsBusy(false);
      }
    },
    [
      calls,
      clearMessages,
      config.supabaseAnonKey,
      config.supabaseUrl,
      config.whatsappAccessToken,
      config.whatsappPhoneNumberId,
      config.whatsappTemplateName,
      regenerateExcel,
    ]
  );

  const triggerAiCall = useCallback(
    async (lead: Lead) => {
      clearMessages();
      setIsBusy(true);
      try {
        if (!config.retellApiKey || !config.retellAgentId) {
          throw new Error(
            'Enter your Retell AI API Key and create/select your Female Voice Agent in Settings first.'
          );
        }

        const fromNum =
          config.retellPhoneNumber || TF_ENERGY_COMPANY.primaryReceivingNumberE164;

        let callResult: { call_id: string; call_status: string };
        if (config.cloudBackendUrl.trim()) {
          const apiBase = config.cloudBackendUrl.replace(/\/$/, '');
          const res = await fetch(`${apiBase}/api/retell/call`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              apiKey: config.retellApiKey,
              agentId: config.retellAgentId,
              fromNumber: fromNum,
              voiceId: config.retellVoiceId,
              lead,
              supabaseUrl: config.supabaseUrl,
              supabaseKey: config.supabaseAnonKey,
            }),
          });
          const data = (await res.json()) as {
            ok: boolean;
            call?: { call_id: string; call_status: string };
            error?: string;
          };
          if (!data.ok || !data.call) throw new Error(data.error || 'Retell call error');
          callResult = data.call;
        } else {
          callResult = await createRetellOutboundCall({
            apiKey: config.retellApiKey,
            agentId: config.retellAgentId,
            fromNumber: fromNum,
            lead,
          });
        }

        const now = new Date().toISOString();
        const updatedLead: Lead = {
          ...lead,
          status: 'calling',
          attempts: lead.attempts + 1,
          lastAttemptAt: now,
          updatedAt: now,
        };
        const callRecord: CallRecord = {
          id: callResult.call_id,
          retellCallId: callResult.call_id,
          leadId: lead.id,
          leadName: lead.name,
          phone: lead.phone,
          direction: 'outbound',
          fromNumber: fromNum,
          toNumber: lead.phone,
          languageUsed: lead.preferredLanguage,
          voiceId: config.retellVoiceId,
          voiceGender: 'female',
          status: 'pending',
          outcome: 'unknown',
          saidYes: false,
          durationSeconds: 0,
          summary: 'Call initiated via Retell AI female voice agent.',
          transcript: '',
          recordingUrl: null,
          answers: {},
          whatsappDispatched: false,
          emailDispatched: false,
          startedAt: now,
          endedAt: null,
        };

        await upsertLeadsLocal([updatedLead]);
        await upsertCallsLocal([callRecord]);
        const [nextLeads, nextCalls] = await Promise.all([getAllLeads(), getAllCalls()]);
        setLeads(nextLeads);
        setCalls(nextCalls);
        await regenerateExcel(nextLeads, nextCalls, followupLogs);
        setStatusBanner(`Retell AI (${config.retellVoiceName}) calling ${lead.name} from ${fromNum}`);
      } catch (e) {
        setErrorMessage(e instanceof Error ? e.message : 'Could not initiate Retell call');
      } finally {
        setIsBusy(false);
      }
    },
    [
      clearMessages,
      config.cloudBackendUrl,
      config.retellAgentId,
      config.retellApiKey,
      config.retellPhoneNumber,
      config.retellVoiceId,
      config.retellVoiceName,
      config.supabaseAnonKey,
      config.supabaseUrl,
      followupLogs,
      regenerateExcel,
    ]
  );

  const triggerAutoCallBatch = useCallback(async () => {
    clearMessages();
    if (!config.autoCallingEnabled) {
      setErrorMessage('Auto-Calling is currently paused in Settings.');
      return 0;
    }
    if (
      !isWithinCallingWindow(
        config.callingWindowStartHour,
        config.callingWindowEndHour
      )
    ) {
      setErrorMessage(
        `Outside Italy calling window (${config.callingWindowStartHour}:00–${config.callingWindowEndHour}:00 Europe/Rome).`
      );
      return 0;
    }

    const eligible = leads
      .filter(
        (l) =>
          (l.status === 'new' || l.status === 'no_answer' || l.status === 'callback') &&
          l.attempts < config.maxAttemptsPerLead
      )
      .slice(0, 3);

    if (eligible.length === 0) {
      setStatusBanner('No eligible pending leads to call right now.');
      return 0;
    }

    let called = 0;
    for (const lead of eligible) {
      await triggerAiCall(lead);
      called++;
    }
    return called;
  }, [
    clearMessages,
    config.autoCallingEnabled,
    config.callingWindowEndHour,
    config.callingWindowStartHour,
    config.maxAttemptsPerLead,
    leads,
    triggerAiCall,
  ]);

  const simulateInboundOrTestCall = useCallback(
    async (params: {
      phone: string;
      name: string;
      language: LanguageCode;
      saidYes: boolean;
      direction: 'outbound' | 'inbound';
    }) => {
      clearMessages();
      setIsBusy(true);
      try {
        const phone = normalizePhoneE164(params.phone);
        const now = new Date().toISOString();
        const leadId = `lead_${phone.replace(/\D/g, '')}`;
        const existing = leads.find((l) => l.phone === phone);

        const answers: Record<string, string> =
          params.language === 'en'
            ? {
                '1.1': `Yes, speaking with ${params.name}`,
                '1.2': 'Yes, has 2 minutes (requested English)',
                '2.1': 'Own detached house',
                '2.4': 'Verona (VR)',
                '3.1': '€185/month electricity',
                '4.1': 'No existing solar panels',
                '6.2': params.saidYes ? 'Yes, interested in €99/month solar + storage' : 'Not now',
                '6.4': params.saidYes ? '8 / 10' : '3 / 10',
                '9.1': params.saidYes ? 'Yes, free site survey next Tuesday morning' : 'Declined',
                '10.3': params.saidYes ? 'Yes, WhatsApp follow-up approved' : 'No',
              }
            : {
                '1.1': `Sì, ${params.name}`,
                '1.2': 'Sì, ha un minuto',
                '2.1': 'Casa di proprietà',
                '2.4': 'Padova (PD)',
                '3.1': '€195/mese luce',
                '4.1': 'Nessun impianto fotovoltaico',
                '6.2': params.saidYes ? 'Sì, interessato a €99/mese' : 'Non interessato ora',
                '6.4': params.saidYes ? '9 / 10' : '2 / 10',
                '9.1': params.saidYes ? 'Sì, sopralluogo gratuito Venerdì mattina' : 'No',
                '10.3': params.saidYes ? 'Sì, autorizzato contatto WhatsApp' : 'No',
              };

        const summary = params.saidYes
          ? params.language === 'en'
            ? `${params.name} answered in English on ${params.direction} call, wants €99/mo solar + storage, scored 8/10, and agreed to site survey + WhatsApp summary.`
            : `${params.name} ha risposto positivamente (${params.direction}), interessato al Fotovoltaico €99/mese (voto 9/10), sopralluogo Venerdì mattina e consenso WhatsApp.`
          : `${params.name} declined at this time; marked for polite follow-up only.`;

        const callId = `sim_${Date.now()}`;
        const callRecord: CallRecord = {
          id: callId,
          retellCallId: callId,
          leadId,
          leadName: params.name,
          phone,
          direction: params.direction,
          fromNumber:
            params.direction === 'inbound'
              ? phone
              : TF_ENERGY_COMPANY.primaryReceivingNumberE164,
          toNumber:
            params.direction === 'inbound'
              ? TF_ENERGY_COMPANY.primaryReceivingNumberE164
              : phone,
          languageUsed: params.language,
          voiceId: config.retellVoiceId,
          voiceGender: 'female',
          status: 'completed',
          outcome: params.saidYes ? 'visit_booked' : 'not_interested',
          saidYes: params.saidYes,
          durationSeconds: params.saidYes ? 162 : 48,
          summary,
          transcript:
            params.language === 'en'
              ? `AI (Giulia): Buongiorno... [Customer switched to English] Hello, I'm the virtual assistant of TF ENERGY...\n${params.name}: ${params.saidYes ? 'Yes, I am interested in the €99/month solar + storage and would like a free site survey.' : 'No thank you right now.'}`
              : `AI (Giulia): Buongiorno, sono l'assistente virtuale di TF ENERGY... Parlo con ${params.name}?\n${params.name}: ${params.saidYes ? 'Sì, mi interessa il fotovoltaico a 99 euro al mese, fissiamo il sopralluogo e mandatemi tutto su WhatsApp.' : 'No grazie, non al momento.'}`,
          recordingUrl: null,
          answers,
          whatsappDispatched: params.saidYes,
          emailDispatched: Boolean(params.saidYes && existing?.email),
          startedAt: now,
          endedAt: now,
        };

        const leadRecord: Lead = {
          id: leadId,
          name: params.name,
          phone,
          email: existing?.email ?? '',
          city: existing?.city ?? (params.language === 'en' ? 'Verona' : 'Padova'),
          address: existing?.address ?? '',
          projectInterest: existing?.projectInterest ?? 'Fotovoltaico + Accumulo',
          source:
            params.direction === 'inbound'
              ? `Inbound ${TF_ENERGY_COMPANY.primaryReceivingNumber}`
              : existing?.source ?? 'Retell AI Call',
          preferredLanguage: params.language,
          status: params.saidYes ? 'visit_booked' : 'not_interested',
          attempts: (existing?.attempts ?? 0) + 1,
          lastAttemptAt: now,
          callbackAt: null,
          visitDatetime: params.saidYes ? 'Venerdì mattina ore 10:00' : null,
          interestScore: params.saidYes ? 9 : 2,
          whatsappSent: params.saidYes,
          emailSent: Boolean(params.saidYes && existing?.email),
          notes: summary,
          createdAt: existing?.createdAt ?? now,
          updatedAt: now,
          syncedToCloud: false,
        };

        await upsertLeadsLocal([leadRecord]);
        await upsertCallsLocal([callRecord]);

        if (params.saidYes) {
          const draft = buildClientFollowupDraft({
            leadName: params.name,
            language: params.language,
            outcome: 'visit_booked',
            surveyDatetime: leadRecord.visitDatetime,
            summary,
          });
          await insertFollowupLogLocal({
            id: `wa_sim_${Date.now()}`,
            leadId,
            callId,
            phone,
            language: params.language,
            messageBody: draft.whatsappText,
            channel: 'whatsapp_cloud_api',
            status: config.whatsappAccessToken ? 'sent' : 'queued',
            externalMessageId: null,
            createdAt: now,
          });
        }

        const [nextLeads, nextCalls, nextLogs] = await Promise.all([
          getAllLeads(),
          getAllCalls(),
          getAllFollowupLogs(),
        ]);
        setLeads(nextLeads);
        setCalls(nextCalls);
        setFollowupLogs(nextLogs);
        await regenerateExcel(nextLeads, nextCalls, nextLogs);
        setStatusBanner(
          `Saved ${params.direction} call Q&A (${params.language.toUpperCase()}) + updated Excel${params.saidYes ? ' + queued WhatsApp follow-up' : ''}.`
        );
      } catch (e) {
        setErrorMessage(e instanceof Error ? e.message : 'Simulation failed');
      } finally {
        setIsBusy(false);
      }
    },
    [
      clearMessages,
      config.retellVoiceId,
      config.whatsappAccessToken,
      leads,
      regenerateExcel,
    ]
  );

  const saveConfig = useCallback(async (next: AutomationConfig) => {
    setConfig(next);
    await saveAutomationConfig(next);
    setStatusBanner('Automation & Retell AI settings securely saved.');
  }, []);

  const saveProfile = useCallback(
    async (next: SecureUserProfile) => {
      setProfile(next);
      await saveSecureUserProfile(next);
      if (config.supabaseUrl && config.supabaseAnonKey) {
        await supabaseUpsertProfile(
          { url: config.supabaseUrl, key: config.supabaseAnonKey },
          next
        ).catch(() => {});
      }
      setStatusBanner('Secure User Data Profile saved & synced.');
    },
    [config.supabaseAnonKey, config.supabaseUrl]
  );

  const uploadProfileAsset = useCallback(
    async (kind: 'avatar' | 'document') => {
      clearMessages();
      setIsBusy(true);
      try {
        let sourceUri = '';
        let fileName = '';
        let contentType = 'application/octet-stream';

        if (kind === 'avatar') {
          const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
          if (!perm.granted) {
            throw new Error('Photo library permission is required to upload profile photo.');
          }
          const picked = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ['images'],
            allowsEditing: true,
            quality: 0.8,
          });
          if (picked.canceled || !picked.assets?.[0]) return;
          sourceUri = picked.assets[0].uri;
          fileName = `avatar_${Date.now()}.jpg`;
          contentType = picked.assets[0].mimeType || 'image/jpeg';
        } else {
          const picked = await DocumentPicker.getDocumentAsync({
            type: ['application/pdf', 'image/*', '*/*'],
            copyToCacheDirectory: true,
          });
          if (picked.canceled || !picked.assets?.[0]) return;
          sourceUri = picked.assets[0].uri;
          fileName = picked.assets[0].name || `profile_doc_${Date.now()}.pdf`;
          contentType = picked.assets[0].mimeType || 'application/pdf';
        }

        const vault = await saveFileToSecureVault(sourceUri, fileName);
        let cloudPath: string | null = null;

        if (config.supabaseUrl && config.supabaseAnonKey) {
          let bytes = vault.bytes;
          if (!bytes && process.env.EXPO_OS !== 'web') {
            bytes = await new File(sourceUri).bytes();
          }
          if (bytes) {
            cloudPath = await supabaseUploadBinary(
              { url: config.supabaseUrl, key: config.supabaseAnonKey },
              `${kind}/${fileName}`,
              bytes,
              contentType
            );
          }
        }

        const nextProfile: SecureUserProfile = {
          ...profile,
          avatarUri: kind === 'avatar' ? vault.uri : profile.avatarUri,
          documentUri: kind === 'document' ? vault.uri : profile.documentUri,
          documentName: kind === 'document' ? fileName : profile.documentName,
          cloudProfileUrl: cloudPath || profile.cloudProfileUrl,
          updatedAt: new Date().toISOString(),
        };

        await saveProfile(nextProfile);
        setStatusBanner(
          cloudPath
            ? `Uploaded ${fileName} to Secure Vault & Cloud Storage.`
            : `Saved ${fileName} in encrypted device Secure Vault.`
        );
      } catch (e) {
        setErrorMessage(e instanceof Error ? e.message : 'Profile upload failed');
      } finally {
        setIsBusy(false);
      }
    },
    [clearMessages, config.supabaseAnonKey, config.supabaseUrl, profile, saveProfile]
  );

  const refreshFemaleVoices = useCallback(async () => {
    clearMessages();
    setIsBusy(true);
    try {
      const voices = await listRetellFemaleVoices(config.retellApiKey);
      setFemaleVoices(voices);
      setStatusBanner(`Loaded ${voices.length} Retell AI female voices.`);
    } catch (e) {
      setErrorMessage(e instanceof Error ? e.message : 'Failed to fetch Retell female voices');
    } finally {
      setIsBusy(false);
    }
  }, [clearMessages, config.retellApiKey]);

  const provisionRetellAgent = useCallback(async () => {
    clearMessages();
    setIsBusy(true);
    try {
      const baseUrl = config.cloudBackendUrl.trim().replace(/\/$/, '');
      const result = await provisionTfEnergyRetellAgent({
        apiKey: config.retellApiKey,
        voiceId: config.retellVoiceId,
        webhookUrl: baseUrl ? `${baseUrl}/api/retell/webhook` : '',
        inboundWebhookUrl: baseUrl ? `${baseUrl}/api/retell/inbound` : '',
        phoneNumber: config.retellPhoneNumber || TF_ENERGY_COMPANY.primaryReceivingNumberE164,
        existingAgentId: config.retellAgentId,
        existingLlmId: config.retellLlmId,
      });

      const nextConfig: AutomationConfig = {
        ...config,
        retellAgentId: result.agentId,
        retellLlmId: result.llmId,
      };
      await saveConfig(nextConfig);
      setStatusBanner(
        result.warning
          ? `Retell Female Agent created (${result.agentId}). ${result.warning}`
          : `Retell Female Agent (${result.agentId}) created & linked to ${config.retellPhoneNumber}!`
      );
    } catch (e) {
      setErrorMessage(e instanceof Error ? e.message : 'Retell provisioning failed');
    } finally {
      setIsBusy(false);
    }
  }, [clearMessages, config, saveConfig]);

  const exportExcel = useCallback(async () => {
    clearMessages();
    setIsBusy(true);
    try {
      const meta = await exportAndShareExcel(leads, calls, followupLogs, chatbotMessages);
      setExcelMeta(meta);
      setStatusBanner(`Excel workbook (${meta.fileName}) saved & ready.`);
    } catch (e) {
      setErrorMessage(e instanceof Error ? e.message : 'Excel export failed');
    } finally {
      setIsBusy(false);
    }
  }, [calls, chatbotMessages, clearMessages, followupLogs, leads]);

  const syncWithCloud = useCallback(async () => {
    clearMessages();
    if (!config.supabaseUrl || !config.supabaseAnonKey) {
      setErrorMessage('Add your Supabase Cloud URL and API Key in Profile & Settings first.');
      return;
    }
    setIsBusy(true);
    try {
      const creds = { url: config.supabaseUrl, key: config.supabaseAnonKey };
      await supabaseUpsertLeads(creds, leads);
      for (const c of calls) {
        await supabaseUpsertCall(creds, c);
      }
      for (const m of chatbotMessages) {
        await supabaseUpsertMessage(creds, m);
      }
      await supabaseUpsertProfile(creds, profile);

      const [cloudLeads, cloudCalls, cloudMessages] = await Promise.all([
        supabaseFetchLeads(creds),
        supabaseFetchCalls(creds),
        supabaseFetchMessages(creds),
      ]);
      await upsertLeadsLocal(cloudLeads);
      await upsertCallsLocal(cloudCalls);
      await insertChatbotMessagesLocal(cloudMessages);

      const [nextLeads, nextCalls, nextChat] = await Promise.all([
        getAllLeads(),
        getAllCalls(),
        getAllChatbotMessages(),
      ]);
      setLeads(nextLeads);
      setCalls(nextCalls);
      setChatbotMessages(nextChat);
      await regenerateExcel(nextLeads, nextCalls, followupLogs, nextChat);
      setStatusBanner(
        `Cloud Database synced: ${nextLeads.length} leads, ${nextCalls.length} calls & ${nextChat.length} AI chats.`
      );
    } catch (e) {
      setErrorMessage(e instanceof Error ? e.message : 'Cloud sync failed');
    } finally {
      setIsBusy(false);
    }
  }, [calls, chatbotMessages, clearMessages, config.supabaseAnonKey, config.supabaseUrl, followupLogs, leads, profile, regenerateExcel]);

  const runGeminiMonitor = useCallback(
    async (question?: string): Promise<GeminiMonitorReport | null> => {
      clearMessages();
      setIsBusy(true);
      try {
        const report = await runGeminiPipelineMonitor({
          apiKey: config.geminiApiKey,
          model: config.geminiModel || 'gemini-2.5-flash',
          leads,
          calls,
          logs: followupLogs,
          retellConfigured: Boolean(config.retellApiKey && config.retellAgentId),
          whatsappConfigured: Boolean(
            config.whatsappPhoneNumberId && config.whatsappAccessToken
          ),
          supabaseConfigured: Boolean(config.supabaseUrl && config.supabaseAnonKey),
          autoCallingEnabled: config.autoCallingEnabled,
          question,
        });
        setGeminiReport(report);
        setStatusBanner(
          `Gemini Monitor updated: Health ${report.healthScore}/100 (${report.statusLabel}).`
        );
        return report;
      } catch (e) {
        setErrorMessage(e instanceof Error ? e.message : 'Gemini Monitor failed');
        return null;
      } finally {
        setIsBusy(false);
      }
    },
    [
      calls,
      clearMessages,
      config.autoCallingEnabled,
      config.geminiApiKey,
      config.geminiModel,
      config.retellAgentId,
      config.retellApiKey,
      config.supabaseAnonKey,
      config.supabaseUrl,
      config.whatsappAccessToken,
      config.whatsappPhoneNumberId,
      followupLogs,
      leads,
    ]
  );

  const analyzeCallWithGemini = useCallback(
    async (call: CallRecord): Promise<CallRecord | null> => {
      clearMessages();
      setIsBusy(true);
      try {
        const res = await analyzeCallTranscriptWithGemini({
          apiKey: config.geminiApiKey,
          model: config.geminiModel || 'gemini-2.5-flash',
          transcript: call.transcript,
          leadName: call.leadName,
          phone: call.phone,
          direction: call.direction,
        });
        const updatedCall: CallRecord = {
          ...call,
          languageUsed: res.languageUsed,
          outcome: res.outcome,
          saidYes: res.saidYes,
          summary: res.summary,
          answers: { ...call.answers, ...res.answers },
        };
        await upsertCallsLocal([updatedCall]);
        const nextCalls = await getAllCalls();
        setCalls(nextCalls);
        await regenerateExcel(leads, nextCalls, followupLogs);
        setStatusBanner(
          `Gemini verified ${Object.keys(updatedCall.answers).length} Q&A answers for ${call.leadName}.`
        );
        return updatedCall;
      } catch (e) {
        setErrorMessage(e instanceof Error ? e.message : 'Gemini call analysis failed');
        return null;
      } finally {
        setIsBusy(false);
      }
    },
    [clearMessages, config.geminiApiKey, config.geminiModel, followupLogs, leads, regenerateExcel]
  );

  const sendAutonomousChatMessage = useCallback(
    async (input: {
      channel: ChatbotChannel;
      senderName: string;
      senderPhone?: string;
      senderEmail?: string;
      subject?: string;
      messageBody: string;
    }): Promise<ChatbotMessage | null> => {
      clearMessages();
      setIsBusy(true);
      try {
        const cleanPhone = input.senderPhone ? normalizePhoneE164(input.senderPhone) : '';
        const matchedLead =
          leads.find(
            (l) =>
              (cleanPhone && l.phone === cleanPhone) ||
              (input.senderEmail && l.email.toLowerCase() === input.senderEmail.toLowerCase())
          ) ?? null;

        const res = await handleAutonomousClientInteraction({
          channel: input.channel,
          senderName: input.senderName,
          senderPhone: cleanPhone || undefined,
          senderEmail: input.senderEmail,
          subject: input.subject,
          messageBody: input.messageBody,
          existingLead: matchedLead,
          credentials: {
            geminiApiKey: config.geminiApiKey,
            geminiModel: config.geminiModel,
            retellApiKey: config.retellApiKey,
            retellAgentId: config.retellAgentId,
            retellPhoneNumber: config.retellPhoneNumber,
            whatsappPhoneNumberId: config.whatsappPhoneNumberId,
            whatsappAccessToken: config.whatsappAccessToken,
            smtpWebhookUrl: config.smtpWebhookUrl,
            supabaseUrl: config.supabaseUrl,
            supabaseKey: config.supabaseAnonKey,
          },
        });

        await insertChatbotMessagesLocal([res.inboundMessage, res.outboundMessage]);
        let nextLeads = leads;
        if (res.updatedLead?.phone) {
          await upsertLeadsLocal([res.updatedLead]);
          nextLeads = await getAllLeads();
          setLeads(nextLeads);
        }

        const nextChat = await getAllChatbotMessages();
        setChatbotMessages(nextChat);
        await regenerateExcel(nextLeads, calls, followupLogs, nextChat);

        setStatusBanner(
          `AI (${res.decision.language.toUpperCase()}) handled ${input.channel.toUpperCase()} · ${res.outboundMessage.actionsTaken.join(', ')}`
        );
        return res.outboundMessage;
      } catch (e) {
        setErrorMessage(e instanceof Error ? e.message : 'Autonomous chatbot error');
        return null;
      } finally {
        setIsBusy(false);
      }
    },
    [calls, clearMessages, config, followupLogs, leads, regenerateExcel]
  );

  const value = useMemo<CrmContextValue>(
    () => ({
      isHydrated,
      isBusy,
      statusBanner,
      errorMessage,
      leads,
      calls,
      followupLogs,
      chatbotMessages,
      config,
      profile,
      excelMeta,
      femaleVoices,
      geminiReport,
      clearMessages,
      refreshAll,
      importCsvFromPicker,
      syncCsvFromUrl,
      addLead,
      updateLeadStatus,
      triggerAiCall,
      triggerAutoCallBatch,
      simulateInboundOrTestCall,
      sendWhatsAppFollowup,
      saveConfig,
      saveProfile,
      uploadProfileAsset,
      refreshFemaleVoices,
      provisionRetellAgent,
      exportExcel,
      syncWithCloud,
      runGeminiMonitor,
      analyzeCallWithGemini,
      sendAutonomousChatMessage,
    }),
    [
      isHydrated,
      isBusy,
      statusBanner,
      errorMessage,
      leads,
      calls,
      followupLogs,
      chatbotMessages,
      config,
      profile,
      excelMeta,
      femaleVoices,
      geminiReport,
      clearMessages,
      refreshAll,
      importCsvFromPicker,
      syncCsvFromUrl,
      addLead,
      updateLeadStatus,
      triggerAiCall,
      triggerAutoCallBatch,
      simulateInboundOrTestCall,
      sendWhatsAppFollowup,
      saveConfig,
      saveProfile,
      uploadProfileAsset,
      refreshFemaleVoices,
      provisionRetellAgent,
      exportExcel,
      syncWithCloud,
      runGeminiMonitor,
      analyzeCallWithGemini,
      sendAutonomousChatMessage,
    ]
  );

  return <CrmContext.Provider value={value}>{children}</CrmContext.Provider>;
}

export function useCrm() {
  const ctx = useContext(CrmContext);
  if (!ctx) throw new Error('useCrm must be used inside CrmProvider');
  return ctx;
}
