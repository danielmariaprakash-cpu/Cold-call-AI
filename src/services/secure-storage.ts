import * as SecureStore from 'expo-secure-store';
import { Directory, File, Paths } from 'expo-file-system';

import { RETELL_DEFAULTS, TF_ENERGY_COMPANY } from '@/constants/tf-energy-kb';
import type { AutomationConfig, SecureUserProfile } from '@/types/crm';

const CONFIG_KEY = 'tf_energy_automation_config_v1';
const PROFILE_KEY = 'tf_energy_secure_profile_v1';

export const DEFAULT_AUTOMATION_CONFIG: AutomationConfig = {
  retellApiKey: '',
  retellAgentId: RETELL_DEFAULTS.agentId,
  retellLlmId: RETELL_DEFAULTS.llmId,
  retellPhoneNumber: TF_ENERGY_COMPANY.primaryReceivingNumberE164,
  retellVoiceId: '11labs-Giulia',
  retellVoiceName: 'Giulia (Italiano · Female)',
  autoCallingEnabled: true,
  callingWindowStartHour: 9,
  callingWindowEndHour: 20,
  maxAttemptsPerLead: 3,
  retryDelayMinutes: 30,
  csvAutoSyncUrl: '',
  csvSyncIntervalMinutes: 15,
  whatsappPhoneNumberId: '',
  whatsappAccessToken: '',
  whatsappTemplateName: '',
  whatsappVerifyToken: 'tf_energy_ai_webhook',
  cloudBackendUrl:
    process.env.EXPO_PUBLIC_API_URL || 'https://im-cold-call-agent.vercel.app',
  supabaseUrl: '',
  supabaseAnonKey: '',
  webhookSecret: '',
  smtpWebhookUrl: '',
  geminiApiKey: '',
  geminiModel: 'gemini-2.5-flash',
  geminiAutoManageEnabled: true,
  autonomousZeroHumanMode: true,
};

export const DEFAULT_USER_PROFILE: SecureUserProfile = {
  fullName: 'Im Cold Call Agent Admin',
  role: 'Solar & Energy Sales Director',
  companyName: TF_ENERGY_COMPANY.legalName,
  vatNumber: TF_ENERGY_COMPANY.vatNumber,
  phoneNumber: TF_ENERGY_COMPANY.primaryReceivingNumber,
  email: TF_ENERGY_COMPANY.email,
  officeAddress: TF_ENERGY_COMPANY.offices.registered,
  avatarUri: null,
  documentUri: null,
  documentName: null,
  biometricOrPinLock: false,
  cloudProfileUrl: null,
  updatedAt: new Date().toISOString(),
};

async function secureGet(key: string): Promise<string | null> {
  if (process.env.EXPO_OS === 'web') {
    try {
      return typeof localStorage !== 'undefined' ? localStorage.getItem(key) : null;
    } catch {
      return null;
    }
  }
  return SecureStore.getItemAsync(key);
}

async function secureSet(key: string, value: string): Promise<void> {
  if (process.env.EXPO_OS === 'web') {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(key, value);
    }
    return;
  }
  await SecureStore.setItemAsync(key, value, {
    keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
  });
}

export async function loadAutomationConfig(): Promise<AutomationConfig> {
  try {
    const raw = await secureGet(CONFIG_KEY);
    if (!raw) return DEFAULT_AUTOMATION_CONFIG;
    const parsed = JSON.parse(raw) as Partial<AutomationConfig>;
    return {
      ...DEFAULT_AUTOMATION_CONFIG,
      ...parsed,
      retellAgentId: parsed.retellAgentId?.trim() || DEFAULT_AUTOMATION_CONFIG.retellAgentId,
      retellLlmId: parsed.retellLlmId?.trim() || DEFAULT_AUTOMATION_CONFIG.retellLlmId,
      retellPhoneNumber:
        parsed.retellPhoneNumber?.trim() || DEFAULT_AUTOMATION_CONFIG.retellPhoneNumber,
    };
  } catch {
    return DEFAULT_AUTOMATION_CONFIG;
  }
}

export async function saveAutomationConfig(config: AutomationConfig): Promise<void> {
  await secureSet(CONFIG_KEY, JSON.stringify(config));
}

export async function loadSecureUserProfile(): Promise<SecureUserProfile> {
  try {
    const raw = await secureGet(PROFILE_KEY);
    if (!raw) return DEFAULT_USER_PROFILE;
    return { ...DEFAULT_USER_PROFILE, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_USER_PROFILE;
  }
}

export async function saveSecureUserProfile(profile: SecureUserProfile): Promise<void> {
  await secureSet(PROFILE_KEY, JSON.stringify({ ...profile, updatedAt: new Date().toISOString() }));
}

/**
 * Copies a user-selected avatar or KYC/profile document into the app's private vault directory.
 */
export async function saveFileToSecureVault(
  sourceUri: string,
  targetFilename: string
): Promise<{ uri: string; bytes: Uint8Array | null }> {
  if (process.env.EXPO_OS === 'web') {
    return { uri: sourceUri, bytes: null };
  }

  const vaultDir = new Directory(Paths.document, 'secure-vault');
  if (!vaultDir.exists) {
    vaultDir.create({ intermediates: true, idempotent: true });
  }

  const destFile = new File(vaultDir, targetFilename);
  const srcFile = new File(sourceUri);
  const bytes = await srcFile.bytes();
  destFile.create({ overwrite: true });
  await destFile.write(bytes);

  return { uri: destFile.uri, bytes };
}
