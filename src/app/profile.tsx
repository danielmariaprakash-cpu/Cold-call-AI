import { useEffect, useState } from 'react';
import {
  Pressable,
  ScrollView,
  Switch,
  Text,
  TextInput,
  View,
  useColorScheme,
} from 'react-native';
import { Image } from 'expo-image';

import { AppIcon } from '@/components/app-icon';
import { BrandLogo } from '@/components/brand-logo';
import { TF_ENERGY_COMPANY } from '@/constants/tf-energy-kb';
import { useCrm } from '@/hooks/use-crm-store';
import { colors } from '@/theme/colors';

export default function ProfileAndSettingsScreen() {
  useColorScheme();
  const {
    profile,
    config,
    femaleVoices,
    isBusy,
    saveProfile,
    saveConfig,
    uploadProfileAsset,
    refreshFemaleVoices,
    provisionRetellAgent,
    syncCsvFromUrl,
  } = useCrm();

  const [profileDraft, setProfileDraft] = useState(profile);
  const [configDraft, setConfigDraft] = useState(config);

  useEffect(() => {
    setProfileDraft(profile);
  }, [profile]);

  useEffect(() => {
    setConfigDraft(config);
  }, [config]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.systemBackground }}>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          padding: 16,
          paddingTop: 16,
          paddingBottom: 48,
          gap: 16,
        }}
      >
        <BrandLogo
          size={44}
          showText
          subtitle="Secure Profile, Gemini Monitor & Retell AI"
        />

        {/* 1. Secure User Data Profile Upload */}
        <SectionCard title="Secure User Data Profile (Encrypted Vault + Cloud)">
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            {profileDraft.avatarUri ? (
              <Image
                source={{ uri: profileDraft.avatarUri }}
                style={{ width: 64, height: 64, borderRadius: 32 }}
                contentFit="cover"
              />
            ) : (
              <View
                style={{
                  width: 64,
                  height: 64,
                  borderRadius: 32,
                  backgroundColor: colors.brandEmeraldSoft,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <AppIcon sf="person.fill" md="person" size={28} color={colors.brandEmerald} />
              </View>
            )}
            <View style={{ flex: 1, gap: 6 }}>
              <Pressable
                onPress={() => void uploadProfileAsset('avatar')}
                disabled={isBusy}
                style={smallActionBtn(colors.brandEmerald)}
              >
                <AppIcon sf="photo" md="photo-camera" size={14} color="#FFFFFF" />
                <Text style={smallBtnText}>Upload Profile Photo</Text>
              </Pressable>
              <Pressable
                onPress={() => void uploadProfileAsset('document')}
                disabled={isBusy}
                style={smallActionBtn(colors.brandIndigo)}
              >
                <AppIcon sf="lock.doc.fill" md="upload-file" size={14} color="#FFFFFF" />
                <Text style={smallBtnText}>
                  {profileDraft.documentName
                    ? `Uploaded: ${profileDraft.documentName}`
                    : 'Upload Secure KYC / Profile Doc'}
                </Text>
              </Pressable>
            </View>
          </View>

          <LabeledInput
            label="Full Name"
            value={profileDraft.fullName}
            onChangeText={(fullName) => setProfileDraft({ ...profileDraft, fullName })}
          />
          <LabeledInput
            label="Company Name"
            value={profileDraft.companyName}
            onChangeText={(companyName) => setProfileDraft({ ...profileDraft, companyName })}
          />
          <LabeledInput
            label="VAT / P.IVA"
            value={profileDraft.vatNumber}
            onChangeText={(vatNumber) => setProfileDraft({ ...profileDraft, vatNumber })}
          />
          <LabeledInput
            label="Receiving / Calling Number"
            value={profileDraft.phoneNumber}
            onChangeText={(phoneNumber) => setProfileDraft({ ...profileDraft, phoneNumber })}
            keyboardType="phone-pad"
          />
          <LabeledInput
            label="Email"
            value={profileDraft.email}
            onChangeText={(email) => setProfileDraft({ ...profileDraft, email })}
            keyboardType="email-address"
          />

          <SwitchRow
            label="Require Device Lock for Vault Access"
            value={profileDraft.biometricOrPinLock}
            onValueChange={(biometricOrPinLock) =>
              setProfileDraft({ ...profileDraft, biometricOrPinLock })
            }
          />

          <Pressable
            onPress={() => void saveProfile(profileDraft)}
            style={primaryBtn(colors.brandEmerald)}
          >
            <Text style={primaryBtnText}>Save Secure Profile</Text>
          </Pressable>
        </SectionCard>

        {/* 2. Gemini AI Operations Manager & Process Monitor */}
        <SectionCard title="Gemini AI Manager & Process Monitor">
          <Text style={{ color: colors.secondaryLabel, fontSize: 12 }}>
            Gemini manages the entire cold-calling workflow: verifies Italian/English Q&A answers, prioritizes leads for Retell AI, monitors +39 351 060 9144, and personalizes WhatsApp follow-ups.
          </Text>
          <LabeledInput
            label="Google Gemini API Key (stored in SecureStore)"
            value={configDraft.geminiApiKey}
            onChangeText={(geminiApiKey) => setConfigDraft({ ...configDraft, geminiApiKey })}
            secureTextEntry
            placeholder="AIza..."
          />
          <LabeledInput
            label="Gemini Model"
            value={configDraft.geminiModel}
            onChangeText={(geminiModel) => setConfigDraft({ ...configDraft, geminiModel })}
            placeholder="gemini-2.5-flash"
          />
          <SwitchRow
            label="Gemini Auto-Manage & Monitor Entire Pipeline"
            value={configDraft.geminiAutoManageEnabled}
            onValueChange={(geminiAutoManageEnabled) =>
              setConfigDraft({ ...configDraft, geminiAutoManageEnabled })
            }
          />
        </SectionCard>

        {/* 3. Retell AI Female Voice & +39 351 060 9144 */}
        <SectionCard title="Retell AI Female Voice & +39 351 060 9144">
          <Text style={{ color: colors.secondaryLabel, fontSize: 12 }}>
            Talks in Italian first, switches to English automatically if requested, uses Retell AI female voice, and answers calls received on {TF_ENERGY_COMPANY.primaryReceivingNumber}.
          </Text>

          <LabeledInput
            label="Retell AI API Key (stored in SecureStore)"
            value={configDraft.retellApiKey}
            onChangeText={(retellApiKey) => setConfigDraft({ ...configDraft, retellApiKey })}
            secureTextEntry
            placeholder="key_..."
          />

          <LabeledInput
            label="Retell Phone Number (E.164 Outbound & Inbound)"
            value={configDraft.retellPhoneNumber}
            onChangeText={(retellPhoneNumber) =>
              setConfigDraft({ ...configDraft, retellPhoneNumber })
            }
            placeholder="+393510609144"
          />

          <LabeledInput
            label="Retell Agent ID (preconfigured · or updated via Provision button)"
            value={configDraft.retellAgentId}
            onChangeText={(retellAgentId) => setConfigDraft({ ...configDraft, retellAgentId })}
            placeholder="agent_c01ddb782f170985d9d366f8d2"
          />

          <LabeledInput
            label="Retell LLM ID"
            value={configDraft.retellLlmId}
            onChangeText={(retellLlmId) => setConfigDraft({ ...configDraft, retellLlmId })}
            placeholder="llm_8b856bb66d60818ec14f3c91be4c"
          />

          <View style={{ gap: 6 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={{ color: colors.secondaryLabel, fontSize: 12, fontWeight: '700' }}>
                Select Female Voice (Retell AI)
              </Text>
              <Pressable onPress={() => void refreshFemaleVoices()}>
                <Text style={{ color: colors.brandIndigo, fontSize: 12, fontWeight: '700' }}>
                  Load Live Female Voices
                </Text>
              </Pressable>
            </View>

            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              {femaleVoices.slice(0, 8).map((v) => {
                const selected = configDraft.retellVoiceId === v.voice_id;
                return (
                  <Pressable
                    key={v.voice_id}
                    onPress={() =>
                      setConfigDraft({
                        ...configDraft,
                        retellVoiceId: v.voice_id,
                        retellVoiceName: v.voice_name,
                      })
                    }
                    style={{
                      paddingHorizontal: 10,
                      paddingVertical: 7,
                      borderRadius: 10,
                      backgroundColor: selected
                        ? colors.brandEmerald
                        : colors.tertiarySystemBackground,
                    }}
                  >
                    <Text
                      style={{
                        color: selected ? '#FFFFFF' : (colors.label as string),
                        fontSize: 12,
                        fontWeight: '600',
                      }}
                    >
                      {v.voice_name}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <Pressable
            onPress={async () => {
              await saveConfig(configDraft);
              await provisionRetellAgent();
            }}
            disabled={isBusy}
            style={primaryBtn(colors.brandIndigo)}
          >
            <Text style={primaryBtnText}>
              Create / Update Bilingual Female Agent in Retell AI
            </Text>
          </Pressable>
        </SectionCard>

        {/* 3. 24/7 Unattended Auto-Calling & CSV Sync */}
        <SectionCard title="24/7 Auto-Calling & CSV Auto-Connect">
          <SwitchRow
            label="Enable Automatic Calling (24/7 Server Cron)"
            value={configDraft.autoCallingEnabled}
            onValueChange={(autoCallingEnabled) =>
              setConfigDraft({ ...configDraft, autoCallingEnabled })
            }
          />
          <SwitchRow
            label="Zero-Human AI Pilot (WhatsApp · Mail · Calls)"
            value={configDraft.autonomousZeroHumanMode}
            onValueChange={(autonomousZeroHumanMode) =>
              setConfigDraft({ ...configDraft, autonomousZeroHumanMode })
            }
          />

          <View style={{ flexDirection: 'row', gap: 10 }}>
            <View style={{ flex: 1 }}>
              <LabeledInput
                label="Rome Start Hour"
                value={String(configDraft.callingWindowStartHour)}
                onChangeText={(v) =>
                  setConfigDraft({
                    ...configDraft,
                    callingWindowStartHour: Number(v) || 9,
                  })
                }
                keyboardType="numeric"
              />
            </View>
            <View style={{ flex: 1 }}>
              <LabeledInput
                label="Rome End Hour"
                value={String(configDraft.callingWindowEndHour)}
                onChangeText={(v) =>
                  setConfigDraft({
                    ...configDraft,
                    callingWindowEndHour: Number(v) || 20,
                  })
                }
                keyboardType="numeric"
              />
            </View>
          </View>

          <LabeledInput
            label="Automatic CSV Feed URL (Google Sheet CSV / CRM)"
            value={configDraft.csvAutoSyncUrl}
            onChangeText={(csvAutoSyncUrl) =>
              setConfigDraft({ ...configDraft, csvAutoSyncUrl })
            }
            placeholder="https://docs.google.com/.../export?format=csv"
          />

          {configDraft.csvAutoSyncUrl ? (
            <Pressable
              onPress={() => void syncCsvFromUrl(configDraft.csvAutoSyncUrl)}
              style={smallActionBtn(colors.brandAmber)}
            >
              <AppIcon sf="arrow.clockwise" md="sync" size={14} color="#FFFFFF" />
              <Text style={smallBtnText}>Test & Sync CSV URL Now</Text>
            </Pressable>
          ) : null}
        </SectionCard>

        {/* 4. WhatsApp Follow-Up & Cloud Database */}
        <SectionCard title="WhatsApp Follow-Up & Supabase Cloud DB">
          <LabeledInput
            label="WhatsApp Cloud Phone Number ID"
            value={configDraft.whatsappPhoneNumberId}
            onChangeText={(whatsappPhoneNumberId) =>
              setConfigDraft({ ...configDraft, whatsappPhoneNumberId })
            }
            placeholder="Meta Phone Number ID"
          />
          <LabeledInput
            label="WhatsApp Cloud Access Token"
            value={configDraft.whatsappAccessToken}
            onChangeText={(whatsappAccessToken) =>
              setConfigDraft({ ...configDraft, whatsappAccessToken })
            }
            secureTextEntry
            placeholder="EAAG..."
          />
          <LabeledInput
            label="WhatsApp Webhook Verify Token"
            value={configDraft.whatsappVerifyToken}
            onChangeText={(whatsappVerifyToken) =>
              setConfigDraft({ ...configDraft, whatsappVerifyToken })
            }
            placeholder="tf_energy_ai_webhook"
          />
          <Text selectable style={{ color: colors.tertiaryLabel, fontSize: 11, lineHeight: 16 }}>
            24/7 Zero-Human Webhooks ({configDraft.cloudBackendUrl.replace(/\/$/, '')}):
            {'\n'}• WhatsApp Chatbot: /api/whatsapp/webhook
            {'\n'}• Inbound Email AI: /api/email/inbound
            {'\n'}• Retell Inbound +39 351 060 9144: /api/retell/inbound
            {'\n'}• Retell Post-Call & Q&A: /api/retell/webhook
          </Text>
          <LabeledInput
            label="Cloud Backend URL (for Retell Webhooks & Cron)"
            value={configDraft.cloudBackendUrl}
            onChangeText={(cloudBackendUrl) =>
              setConfigDraft({ ...configDraft, cloudBackendUrl })
            }
            placeholder="https://your-tf-energy-app.vercel.app"
          />
          <LabeledInput
            label="Supabase Project URL"
            value={configDraft.supabaseUrl}
            onChangeText={(supabaseUrl) => setConfigDraft({ ...configDraft, supabaseUrl })}
            placeholder="https://xxxx.supabase.co"
          />
          <LabeledInput
            label="Supabase API Key"
            value={configDraft.supabaseAnonKey}
            onChangeText={(supabaseAnonKey) =>
              setConfigDraft({ ...configDraft, supabaseAnonKey })
            }
            secureTextEntry
            placeholder="eyJ..."
          />

          {configDraft.cloudBackendUrl ? (
            <Text selectable style={{ color: colors.tertiaryLabel, fontSize: 11 }}>
              Retell Post-Call Webhook: {configDraft.cloudBackendUrl.replace(/\/$/, '')}/api/retell/webhook
              {'\n'}Retell Inbound (+39 351 060 9144): {configDraft.cloudBackendUrl.replace(/\/$/, '')}/api/retell/inbound
            </Text>
          ) : null}

          <Pressable
            onPress={() => void saveConfig(configDraft)}
            style={primaryBtn(colors.brandEmerald)}
          >
            <Text style={primaryBtnText}>Save All AI, WhatsApp & Cloud Settings</Text>
          </Pressable>
        </SectionCard>
      </ScrollView>
    </View>
  );
}

function SectionCard({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <View
      style={{
        backgroundColor: colors.secondarySystemBackground,
        borderRadius: 16,
        borderCurve: 'continuous',
        padding: 15,
        gap: 10,
        boxShadow: '0 1px 4px rgba(0,0,0,0.05)',
      }}
    >
      <Text style={{ color: colors.label, fontSize: 16, fontWeight: '800' }}>{title}</Text>
      {children}
    </View>
  );
}

function SwitchRow({
  label,
  value,
  onValueChange,
}: {
  label: string;
  value: boolean;
  onValueChange: (v: boolean) => void;
}) {
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
        paddingVertical: 4,
      }}
    >
      <Text style={{ color: colors.label, fontSize: 13, fontWeight: '600', flex: 1 }}>
        {label}
      </Text>
      <Switch value={value} onValueChange={onValueChange} />
    </View>
  );
}

function LabeledInput({
  label,
  value,
  onChangeText,
  placeholder,
  secureTextEntry,
  keyboardType,
}: {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  placeholder?: string;
  secureTextEntry?: boolean;
  keyboardType?: 'default' | 'phone-pad' | 'email-address' | 'numeric';
}) {
  return (
    <View style={{ gap: 4 }}>
      <Text style={{ color: colors.secondaryLabel, fontSize: 12, fontWeight: '600' }}>
        {label}
      </Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.tertiaryLabel as string}
        secureTextEntry={secureTextEntry}
        keyboardType={keyboardType}
        autoCapitalize="none"
        style={{
          backgroundColor: colors.tertiarySystemBackground,
          color: colors.label,
          borderRadius: 10,
          paddingHorizontal: 12,
          paddingVertical: 10,
          fontSize: 14,
        }}
      />
    </View>
  );
}

function primaryBtn(bg: string) {
  return {
    backgroundColor: bg,
    paddingVertical: 13,
    borderRadius: 12,
    alignItems: 'center' as const,
    marginTop: 2,
  };
}

const primaryBtnText = {
  color: '#FFFFFF',
  fontSize: 14,
  fontWeight: '700' as const,
};

function smallActionBtn(bg: string) {
  return {
    backgroundColor: bg,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 10,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 6,
  };
}

const smallBtnText = {
  color: '#FFFFFF',
  fontSize: 12,
  fontWeight: '700' as const,
};
