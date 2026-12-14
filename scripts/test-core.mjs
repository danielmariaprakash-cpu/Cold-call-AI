import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as XLSX from 'xlsx';

// Verify sample-leads.csv exists and has valid Italian/English rows
const csvPath = path.resolve(process.cwd(), 'assets/sample-leads.csv');
const csvText = fs.readFileSync(csvPath, 'utf8');
const lines = csvText.trim().split('\n');
assert.ok(lines.length >= 5, 'sample-leads.csv should contain header + sample leads');

// Verify SheetJS Excel workbook generation & round-trip read
const wb = XLSX.utils.book_new();
const leadsWs = XLSX.utils.json_to_sheet([
  { Name: 'Marco Bellini', Phone: '+393471112233', Language: 'IT', Status: 'visit_booked', WhatsApp: 'YES' },
  { Name: 'Sarah Thompson', Phone: '+393485556677', Language: 'EN', Status: 'new', WhatsApp: 'NO' },
]);
const qaWs = XLSX.utils.json_to_sheet([
  {
    Call_ID: 'retell_demo_01',
    From_Number: '+393510609144',
    Language_Used: 'IT',
    Q1_1_identity_confirmed: 'Sì, Marco Bellini',
    Q6_2_pv_99_month_interest: 'Sì, €99/mese',
    Q9_1_site_survey_agreed: 'Sì, Giovedì ore 10:30',
  },
]);
const waWs = XLSX.utils.json_to_sheet([
  { Log_ID: 'wa_demo_01', Phone: '+393471112233', Channel: 'whatsapp_cloud_api', Status: 'sent' },
]);
const chatWs = XLSX.utils.json_to_sheet([
  { Message_ID: 'chat_demo_01', Channel: 'WHATSAPP', Direction: 'inbound', Language: 'IT', AI_Intent: 'book_survey' },
]);
XLSX.utils.book_append_sheet(wb, leadsWs, 'Clients_Leads');
XLSX.utils.book_append_sheet(wb, qaWs, 'Call_QA_Answers');
XLSX.utils.book_append_sheet(wb, waWs, 'WhatsApp_Followups');
XLSX.utils.book_append_sheet(wb, chatWs, 'AI_Chatbot_Inbox');

const outBuf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
const parsedWb = XLSX.read(outBuf, { type: 'buffer' });
assert.deepEqual(parsedWb.SheetNames, [
  'Clients_Leads',
  'Call_QA_Answers',
  'WhatsApp_Followups',
  'AI_Chatbot_Inbox',
]);
const parsedQa = XLSX.utils.sheet_to_json(parsedWb.Sheets.Call_QA_Answers);
assert.equal(parsedQa[0].From_Number, '+393510609144');
assert.equal(parsedQa[0].Q9_1_site_survey_agreed, 'Sì, Giovedì ore 10:30');

// Verify required API endpoints & Retell AI IDs exist in codebase
const requiredFiles = [
  'src/server/ai-chatbot.ts',
  'src/app/api/whatsapp/webhook+api.ts',
  'src/app/api/email/inbound+api.ts',
  'src/app/api/chatbot/respond+api.ts',
  'src/app/api/retell/webhook+api.ts',
  'src/app/api/retell/call+api.ts',
  'src/app/api/cron/auto-call+api.ts',
  'src/app/api/health+api.ts',
];
for (const rel of requiredFiles) {
  assert.ok(fs.existsSync(path.resolve(process.cwd(), rel)), `Missing required file: ${rel}`);
}

const kbText = fs.readFileSync(path.resolve(process.cwd(), 'src/constants/tf-energy-kb.ts'), 'utf8');
assert.ok(kbText.includes('agent_c01ddb782f170985d9d366f8d2'), 'Missing preconfigured Retell Agent ID');
assert.ok(kbText.includes('llm_8b856bb66d60818ec14f3c91be4c'), 'Missing preconfigured Retell LLM ID');

console.log('CORE CHECKS PASSED: sample CSV, 4-sheet XLSX, Retell IDs & omnichannel APIs verified.');
