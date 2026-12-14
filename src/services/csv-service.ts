import * as DocumentPicker from 'expo-document-picker';
import { File } from 'expo-file-system';

import { parseLeadsFromCsv } from '@/server/csv-parser';
import type { Lead } from '@/types/crm';

export async function pickAndParseCsvFile(): Promise<{
  leads: Lead[];
  fileName: string;
} | null> {
  const result = await DocumentPicker.getDocumentAsync({
    type: ['text/csv', 'text/comma-separated-values', 'application/csv', 'text/plain', '*/*'],
    copyToCacheDirectory: true,
    multiple: false,
  });

  if (result.canceled || !result.assets?.[0]) {
    return null;
  }

  const asset = result.assets[0];
  let csvText = '';

  if (process.env.EXPO_OS === 'web') {
    const res = await fetch(asset.uri);
    csvText = await res.text();
  } else {
    const file = new File(asset.uri);
    csvText = await file.text();
  }

  const leads = parseLeadsFromCsv(csvText, `CSV: ${asset.name}`);
  return { leads, fileName: asset.name };
}

export async function fetchAndParseCsvUrl(url: string): Promise<Lead[]> {
  if (!url.trim()) return [];
  const res = await fetch(url.trim());
  if (!res.ok) {
    throw new Error(`CSV URL returned HTTP ${res.status}`);
  }
  const csvText = await res.text();
  return parseLeadsFromCsv(csvText, 'Auto CSV Sync');
}
