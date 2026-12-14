import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as XLSX from 'xlsx';

import { TF_ENERGY_QUESTION_BANK } from '@/constants/tf-energy-kb';
import type { CallRecord, ChatbotMessage, Lead, WhatsAppLog } from '@/types/crm';

export const EXCEL_FILENAME = 'tf_energy_cold_calls.xlsx';

export interface ExcelPreviewData {
  fileUri: string;
  fileName: string;
  generatedAt: string;
  leadsRowCount: number;
  answersRowCount: number;
  followupRowCount: number;
  chatbotRowCount: number;
  previewRows: Array<Record<string, string | number>>;
}

export function buildWorkbook(
  leads: Lead[],
  calls: CallRecord[],
  logs: WhatsAppLog[],
  chatbotMessages: ChatbotMessage[] = []
): XLSX.WorkBook {
  const wb = XLSX.utils.book_new();

  // Sheet 1: Clients & Call Outcomes
  const leadsSheetRows = leads.map((l) => ({
    ID: l.id,
    Name: l.name,
    Phone: l.phone,
    Email: l.email,
    City: l.city,
    Address: l.address,
    Project_Interest: l.projectInterest,
    Language: l.preferredLanguage.toUpperCase(),
    Status: l.status,
    Interest_Score: l.interestScore ?? '',
    Site_Survey_Slot: l.visitDatetime ?? '',
    Attempts: l.attempts,
    WhatsApp_Sent: l.whatsappSent ? 'YES' : 'NO',
    Email_Sent: l.emailSent ? 'YES' : 'NO',
    Source: l.source,
    Notes: l.notes,
    Updated_At: l.updatedAt,
  }));
  const wsLeads = XLSX.utils.json_to_sheet(
    leadsSheetRows.length > 0 ? leadsSheetRows : [{ Info: 'No leads yet' }]
  );
  XLSX.utils.book_append_sheet(wb, wsLeads, 'Clients_Leads');

  // Sheet 2: Q&A Extracted Answers (every question 1.1 - 10.4 + structured fields)
  const qaRows: Array<Record<string, string | number>> = [];
  for (const call of calls) {
    const row: Record<string, string | number> = {
      Call_ID: call.retellCallId,
      Direction: call.direction,
      From_Number: call.fromNumber,
      Client_Name: call.leadName,
      Client_Phone: call.phone,
      Language_Used: call.languageUsed.toUpperCase(),
      Female_Voice_ID: call.voiceId,
      Outcome: call.outcome,
      Said_YES: call.saidYes ? 'YES' : 'NO',
      Duration_Sec: call.durationSeconds,
      WhatsApp_Sent: call.whatsappDispatched ? 'YES' : 'NO',
      Summary: call.summary,
    };

    for (const q of TF_ENERGY_QUESTION_BANK) {
      const answerVal = call.answers[q.id] ?? call.answers[q.fieldKey] ?? '';
      row[`Q${q.id}_${q.fieldKey}`] = answerVal;
    }

    // Include any extra structured keys returned by Retell AI
    for (const [k, v] of Object.entries(call.answers)) {
      if (!Object.prototype.hasOwnProperty.call(row, k) && !TF_ENERGY_QUESTION_BANK.some((q) => q.id === k || q.fieldKey === k)) {
        row[k] = v;
      }
    }

    qaRows.push(row);
  }
  const wsQa = XLSX.utils.json_to_sheet(
    qaRows.length > 0 ? qaRows : [{ Info: 'No call Q&A answers recorded yet' }]
  );
  XLSX.utils.book_append_sheet(wb, wsQa, 'Call_QA_Answers');

  // Sheet 3: WhatsApp & Email Follow-up Log
  const logRows = logs.map((log) => ({
    Log_ID: log.id,
    Phone: log.phone,
    Language: log.language.toUpperCase(),
    Channel: log.channel,
    Status: log.status,
    Message_Body: log.messageBody,
    External_ID: log.externalMessageId ?? '',
    Created_At: log.createdAt,
  }));
  const wsLogs = XLSX.utils.json_to_sheet(
    logRows.length > 0 ? logRows : [{ Info: 'No WhatsApp/Email follow-ups sent yet' }]
  );
  XLSX.utils.book_append_sheet(wb, wsLogs, 'WhatsApp_Followups');

  // Sheet 4: Autonomous Omnichannel AI Chatbot Inbox (WhatsApp + Email + Calls)
  const chatRows = chatbotMessages.map((m) => ({
    Message_ID: m.id,
    Channel: m.channel.toUpperCase(),
    Direction: m.direction,
    Client_Name: m.leadName,
    Sender: m.sender,
    Recipient: m.recipient,
    Subject: m.subject,
    Language: m.language.toUpperCase(),
    AI_Intent: m.aiIntent,
    Actions_Taken: m.actionsTaken.join(' | '),
    Status: m.status,
    Body: m.body,
    Created_At: m.createdAt,
  }));
  const wsChat = XLSX.utils.json_to_sheet(
    chatRows.length > 0 ? chatRows : [{ Info: 'No AI Chatbot messages recorded yet' }]
  );
  XLSX.utils.book_append_sheet(wb, wsChat, 'AI_Chatbot_Inbox');

  return wb;
}

export async function saveExcelWorkbookInApp(
  leads: Lead[],
  calls: CallRecord[],
  logs: WhatsAppLog[],
  chatbotMessages: ChatbotMessage[] = []
): Promise<ExcelPreviewData> {
  const wb = buildWorkbook(leads, calls, logs, chatbotMessages);
  const generatedAt = new Date().toISOString();

  const previewRows = leads.slice(0, 25).map((l) => ({
    Name: l.name,
    Phone: l.phone,
    Lang: l.preferredLanguage.toUpperCase(),
    Status: l.status,
    Score: l.interestScore ?? '-',
    WhatsApp: l.whatsappSent ? 'Sent' : 'Pending',
  }));

  if (process.env.EXPO_OS === 'web') {
    return {
      fileUri: `memory://${EXCEL_FILENAME}`,
      fileName: EXCEL_FILENAME,
      generatedAt,
      leadsRowCount: leads.length,
      answersRowCount: calls.length,
      followupRowCount: logs.length,
      chatbotRowCount: chatbotMessages.length,
      previewRows,
    };
  }

  const bytesArray = XLSX.write(wb, { type: 'array', bookType: 'xlsx' }) as ArrayBuffer | number[];
  const uint8 = bytesArray instanceof Uint8Array ? bytesArray : new Uint8Array(bytesArray);

  const excelFile = new File(Paths.document, EXCEL_FILENAME);
  excelFile.create({ overwrite: true });
  await excelFile.write(uint8);

  return {
    fileUri: excelFile.uri,
    fileName: EXCEL_FILENAME,
    generatedAt,
    leadsRowCount: leads.length,
    answersRowCount: calls.length,
    followupRowCount: logs.length,
    chatbotRowCount: chatbotMessages.length,
    previewRows,
  };
}

export async function exportAndShareExcel(
  leads: Lead[],
  calls: CallRecord[],
  logs: WhatsAppLog[],
  chatbotMessages: ChatbotMessage[] = []
): Promise<ExcelPreviewData> {
  if (process.env.EXPO_OS === 'web') {
    const wb = buildWorkbook(leads, calls, logs, chatbotMessages);
    XLSX.writeFile(wb, EXCEL_FILENAME);
    return {
      fileUri: `download://${EXCEL_FILENAME}`,
      fileName: EXCEL_FILENAME,
      generatedAt: new Date().toISOString(),
      leadsRowCount: leads.length,
      answersRowCount: calls.length,
      followupRowCount: logs.length,
      chatbotRowCount: chatbotMessages.length,
      previewRows: [],
    };
  }

  const meta = await saveExcelWorkbookInApp(leads, calls, logs, chatbotMessages);
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(meta.fileUri, {
      mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      dialogTitle: 'Export TF ENERGY Cold Calls (.xlsx)',
      UTI: 'com.microsoft.excel.xlsx',
    });
  }
  return meta;
}
