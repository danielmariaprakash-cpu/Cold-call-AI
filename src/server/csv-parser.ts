import type { LanguageCode, Lead } from '@/types/crm';

export function normalizePhoneE164(raw: string, defaultCountryPrefix = '+39'): string {
  const trimmed = (raw ?? '').trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('+')) {
    return '+' + trimmed.slice(1).replace(/\D/g, '');
  }
  if (trimmed.startsWith('00')) {
    return '+' + trimmed.slice(2).replace(/\D/g, '');
  }
  const digits = trimmed.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('39') && digits.length >= 11) {
    return '+' + digits;
  }
  return `${defaultCountryPrefix}${digits}`;
}

export function parseCsvRows(csvText: string): string[][] {
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentField = '';
  let inQuotes = false;

  const normalized = csvText.replace(/\r\n/g, '\n').replace(/\r/g, '\n');

  for (let i = 0; i < normalized.length; i++) {
    const ch = normalized[i];
    const next = normalized[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        currentField += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        currentField += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',' || ch === ';') {
      currentRow.push(currentField.trim());
      currentField = '';
    } else if (ch === '\n') {
      currentRow.push(currentField.trim());
      if (currentRow.some((cell) => cell.length > 0)) {
        rows.push(currentRow);
      }
      currentRow = [];
      currentField = '';
    } else {
      currentField += ch;
    }
  }

  currentRow.push(currentField.trim());
  if (currentRow.some((cell) => cell.length > 0)) {
    rows.push(currentRow);
  }

  return rows;
}

function detectColumnIndex(headers: string[], candidates: string[]): number {
  const lower = headers.map((h) => h.toLowerCase().replace(/[^a-z0-9]/g, ''));
  for (const candidate of candidates) {
    const idx = lower.findIndex((h) => h === candidate || h.includes(candidate));
    if (idx !== -1) return idx;
  }
  return -1;
}

export function parseLeadsFromCsv(csvText: string, sourceLabel = 'CSV Import'): Lead[] {
  const rows = parseCsvRows(csvText);
  if (rows.length < 2) return [];

  const headers = rows[0];
  const nameIdx = detectColumnIndex(headers, ['fullname', 'nome', 'name', 'cliente', 'client', 'leadname']);
  const phoneIdx = detectColumnIndex(headers, [
    'phone',
    'telefono',
    'cellulare',
    'mobile',
    'numero',
    'phonenumber',
    'tel',
  ]);
  const emailIdx = detectColumnIndex(headers, ['email', 'mail', 'posta']);
  const cityIdx = detectColumnIndex(headers, ['city', 'comune', 'citta', 'town', 'provincia', 'localita']);
  const addressIdx = detectColumnIndex(headers, ['address', 'indirizzo', 'via']);
  const projectIdx = detectColumnIndex(headers, [
    'project',
    'progetto',
    'interesse',
    'product',
    'prodotto',
    'service',
  ]);
  const langIdx = detectColumnIndex(headers, ['language', 'lingua', 'lang']);
  const notesIdx = detectColumnIndex(headers, ['notes', 'note', 'commenti', 'dettagli']);

  const now = new Date().toISOString();
  const seenPhones = new Set<string>();
  const leads: Lead[] = [];

  for (let r = 1; r < rows.length; r++) {
    const row = rows[r];
    const rawPhone = phoneIdx >= 0 ? row[phoneIdx] : row[1] ?? '';
    const phone = normalizePhoneE164(rawPhone);
    if (!phone || seenPhones.has(phone)) continue;
    seenPhones.add(phone);

    const rawLang = (langIdx >= 0 ? row[langIdx] : 'it').toLowerCase();
    const preferredLanguage: LanguageCode = rawLang.startsWith('en') ? 'en' : 'it';

    const name = (nameIdx >= 0 ? row[nameIdx] : row[0]) || `Cliente ${phone.slice(-4)}`;

    leads.push({
      id: `lead_${phone.replace(/\D/g, '')}`,
      name,
      phone,
      email: emailIdx >= 0 ? row[emailIdx] ?? '' : '',
      city: cityIdx >= 0 ? row[cityIdx] ?? '' : '',
      address: addressIdx >= 0 ? row[addressIdx] ?? '' : '',
      projectInterest:
        (projectIdx >= 0 ? row[projectIdx] : '') || 'Fotovoltaico + Accumulo',
      source: sourceLabel,
      preferredLanguage,
      status: 'new',
      attempts: 0,
      lastAttemptAt: null,
      callbackAt: null,
      visitDatetime: null,
      interestScore: null,
      whatsappSent: false,
      emailSent: false,
      notes: notesIdx >= 0 ? row[notesIdx] ?? '' : '',
      createdAt: now,
      updatedAt: now,
      syncedToCloud: false,
    });
  }

  return leads;
}
