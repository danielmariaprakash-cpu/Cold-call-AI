import { useEffect, useState } from 'react';
import { router } from 'expo-router';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  TextInput,
  View,
  useColorScheme,
} from 'react-native';
import * as Haptics from 'expo-haptics';

import { AppIcon } from '@/components/app-icon';
import { BrandLogo } from '@/components/brand-logo';
import { SheetModal } from '@/components/sheet-modal';
import { StatCard } from '@/components/stat-card';
import { LanguageBadge, StatusBadge } from '@/components/status-badge';
import { TF_ENERGY_COMPANY } from '@/constants/tf-energy-kb';
import { useCrm } from '@/hooks/use-crm-store';
import { getRomeTimeInfo, isWithinCallingWindow } from '@/server/rome-time';
import { colors } from '@/theme/colors';
import type { LanguageCode } from '@/types/crm';

export default function OverviewScreen() {
  useColorScheme();
  const {
    leads,
    calls,
    followupLogs,
    chatbotMessages,
    config,
    excelMeta,
    geminiReport,
    isBusy,
    statusBanner,
    errorMessage,
    clearMessages,
    refreshAll,
    importCsvFromPicker,
    triggerAutoCallBatch,
    exportExcel,
    simulateInboundOrTestCall,
    runGeminiMonitor,
  } = useCrm();

  const [testSheetOpen, setTestSheetOpen] = useState(false);
  const [geminiSheetOpen, setGeminiSheetOpen] = useState(false);
  const [geminiPrompt, setGeminiPrompt] = useState('');
  const [testName, setTestName] = useState('Giulia Conti');
  const [testPhone, setTestPhone] = useState('+39 347 987 6543');
  const [testLang, setTestLang] = useState<LanguageCode>('it');
  const [testDirection, setTestDirection] = useState<'outbound' | 'inbound'>('inbound');
  const [testSaidYes, setTestSaidYes] = useState(true);

  const [romeTimeLabel, setRomeTimeLabel] = useState('Europe/Rome');
  const [windowOpen, setWindowOpen] = useState(true);

  useEffect(() => {
    setRomeTimeLabel(getRomeTimeInfo().isoRome);
    setWindowOpen(
      isWithinCallingWindow(config.callingWindowStartHour, config.callingWindowEndHour)
    );
  }, [config.callingWindowEndHour, config.callingWindowStartHour]);

  const yesCount = leads.filter(
    (l) =>
      l.status === 'interested' ||
      l.status === 'visit_booked' ||
      l.status === 'visit_confirmed'
  ).length;

  const recentCalls = calls.slice(0, 4);

  const handleAction = async (fn: () => Promise<unknown>) => {
    if (process.env.EXPO_OS === 'ios') {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    await fn();
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.systemBackground }}>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        refreshControl={
          <RefreshControl refreshing={isBusy} onRefresh={() => void refreshAll()} />
        }
        contentContainerStyle={{
          padding: 16,
          paddingTop: 16,
          paddingBottom: 36,
          gap: 16,
        }}
      >
        {/* Header Hero Card (Blue-Violet Brand Matching Uploaded Logo) */}
        <View
          style={{
            backgroundColor: colors.brandPrimary,
            borderRadius: 20,
            borderCurve: 'continuous',
            padding: 18,
            gap: 10,
            boxShadow: '0 8px 22px rgba(37, 99, 235, 0.28)',
          }}
        >
          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 10,
            }}
          >
            <View style={{ flex: 1 }}>
              <BrandLogo
                size={46}
                showText
                lightText
                subtitle={`${TF_ENERGY_COMPANY.legalName} · Gemini + Retell AI`}
              />
            </View>
            <View
              style={{
                backgroundColor: config.autoCallingEnabled
                  ? 'rgba(255,255,255,0.2)'
                  : 'rgba(220,38,38,0.45)',
                paddingHorizontal: 10,
                paddingVertical: 5,
                borderRadius: 999,
              }}
            >
              <Text style={{ color: '#FFFFFF', fontSize: 11, fontWeight: '700' }}>
                {config.autoCallingEnabled ? '24/7 AUTO ON' : 'AUTO PAUSED'}
              </Text>
            </View>
          </View>

          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            <View
              style={{
                backgroundColor: 'rgba(255,255,255,0.16)',
                paddingHorizontal: 10,
                paddingVertical: 5,
                borderRadius: 10,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 6,
              }}
            >
              <AppIcon sf="phone.arrow.down.left.fill" md="phone-callback" size={14} color="#FFFFFF" />
              <Text selectable style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '600' }}>
                Line: {TF_ENERGY_COMPANY.primaryReceivingNumber}
              </Text>
            </View>
            <View
              style={{
                backgroundColor: 'rgba(255,255,255,0.16)',
                paddingHorizontal: 10,
                paddingVertical: 5,
                borderRadius: 10,
              }}
            >
              <Text style={{ color: '#ECFDF5', fontSize: 12, fontWeight: '600' }}>
                Voice: Retell Female ({config.retellVoiceName.split(' ')[0]})
              </Text>
            </View>
          </View>

          <Text style={{ color: '#D1FAE5', fontSize: 12 }}>
            Italian 1st → English auto-switch · {romeTimeLabel} ·{' '}
            {windowOpen ? 'Calling Window Open' : 'Quiet Hours (WhatsApp Only)'}
          </Text>
        </View>

        {/* Feedback Banners */}
        {statusBanner ? (
          <Pressable
            onPress={clearMessages}
            style={{
              backgroundColor: colors.brandEmeraldSoft,
              padding: 12,
              borderRadius: 12,
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 8,
            }}
          >
            <Text selectable style={{ color: colors.brandEmerald, fontSize: 13, fontWeight: '600', flex: 1 }}>
              {statusBanner}
            </Text>
            <AppIcon sf="xmark.circle.fill" md="close" size={18} color={colors.brandEmerald} />
          </Pressable>
        ) : null}

        {errorMessage ? (
          <Pressable
            onPress={clearMessages}
            style={{
              backgroundColor: colors.brandRedSoft,
              padding: 12,
              borderRadius: 12,
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 8,
            }}
          >
            <Text selectable style={{ color: colors.brandRed, fontSize: 13, fontWeight: '600', flex: 1 }}>
              {errorMessage}
            </Text>
            <AppIcon sf="xmark.circle.fill" md="close" size={18} color={colors.brandRed} />
          </Pressable>
        ) : null}

        {/* KPI Cards */}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          <StatCard
            title="CSV & Cloud Clients"
            value={leads.length}
            subtitle={`${leads.filter((l) => l.status === 'new').length} pending`}
            accentColor={colors.brandIndigo}
          />
          <StatCard
            title="AI Calls & Q&A"
            value={calls.length}
            subtitle="Retell Female AI"
            accentColor={colors.brandEmerald}
          />
          <StatCard
            title="Said YES / Surveys"
            value={yesCount}
            subtitle="Auto WhatsApp ready"
            accentColor={colors.brandWhatsApp}
          />
          <StatCard
            title="WhatsApp Sent"
            value={followupLogs.length}
            subtitle={excelMeta ? `${excelMeta.fileName}` : 'Excel synced'}
            accentColor={colors.brandAmber}
          />
        </View>

        {/* Quick Actions */}
        <View style={{ gap: 10 }}>
          <Text style={{ color: colors.label, fontSize: 16, fontWeight: '700' }}>
            Quick Actions
          </Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
            <ActionTile
              sf="doc.badge.plus"
              md="upload-file"
              title="Import CSV Leads"
              subtitle="Auto-map & dedupe"
              tint={colors.brandIndigo}
              onPress={() => void handleAction(importCsvFromPicker)}
            />
            <ActionTile
              sf="phone.badge.waveform.fill"
              md="auto-awesome"
              title="Run Auto-Dialer"
              subtitle="Calls pending leads"
              tint={colors.brandEmerald}
              onPress={() => void handleAction(triggerAutoCallBatch)}
            />
            <ActionTile
              sf="tablecells.badge.ellipsis"
              md="download"
              title="Export Excel (.xlsx)"
              subtitle="All Q&A & clients"
              tint={colors.brandAmber}
              onPress={() => void handleAction(exportExcel)}
            />
            <ActionTile
              sf="waveform.circle.fill"
              md="record-voice-over"
              title="Test Call +39 351..."
              subtitle="Verify IT/EN + WA"
              tint={colors.brandWhatsApp}
              onPress={() => setTestSheetOpen(true)}
            />
          </View>
        </View>

        {/* Gemini AI Process Manager & Monitor Card */}
        <View
          style={{
            backgroundColor: colors.secondarySystemBackground,
            borderRadius: 16,
            borderCurve: 'continuous',
            padding: 15,
            gap: 10,
            boxShadow: '0 2px 10px rgba(79, 70, 229, 0.12)',
          }}
        >
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
              <AppIcon sf="sparkles" md="auto-awesome" size={20} color={colors.brandViolet} />
              <Text style={{ color: colors.label, fontSize: 16, fontWeight: '800' }}>
                Gemini AI Manager & Monitor
              </Text>
            </View>
            <View
              style={{
                backgroundColor: colors.brandPrimarySoft,
                paddingHorizontal: 8,
                paddingVertical: 3,
                borderRadius: 999,
              }}
            >
              <Text style={{ color: colors.brandPrimary, fontSize: 11, fontWeight: '700' }}>
                {geminiReport ? `Score ${geminiReport.healthScore}/100` : config.geminiAutoManageEnabled ? 'MANAGING' : 'STANDBY'}
              </Text>
            </View>
          </View>

          <Text style={{ color: colors.secondaryLabel, fontSize: 13, lineHeight: 19 }}>
            {geminiReport
              ? geminiReport.executiveSummary
              : 'Gemini supervises the entire cold-calling process: prioritizes CSV leads, audits Retell AI Italian/English transcripts, verifies all 46 Q&A answers, and manages WhatsApp follow-ups.'}
          </Text>

          {geminiReport?.anomaliesAndAlerts?.length ? (
            <View style={{ gap: 4 }}>
              {geminiReport.anomaliesAndAlerts.slice(0, 2).map((alert, i) => (
                <Text key={i} style={{ color: colors.brandAmber, fontSize: 12, fontWeight: '600' }}>
                  • {alert}
                </Text>
              ))}
            </View>
          ) : null}

          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Pressable
              onPress={() => void handleAction(() => runGeminiMonitor())}
              disabled={isBusy}
              style={{
                flex: 1,
                backgroundColor: colors.brandPrimary,
                paddingVertical: 11,
                borderRadius: 11,
                alignItems: 'center',
              }}
            >
              <Text style={{ color: '#FFFFFF', fontSize: 13, fontWeight: '700' }}>
                Run Gemini Audit
              </Text>
            </Pressable>
            <Pressable
              onPress={() => setGeminiSheetOpen(true)}
              style={{
                flex: 1,
                backgroundColor: colors.brandViolet,
                paddingVertical: 11,
                borderRadius: 11,
                alignItems: 'center',
              }}
            >
              <Text style={{ color: '#FFFFFF', fontSize: 13, fontWeight: '700' }}>
                Ask Gemini Manager
              </Text>
            </Pressable>
          </View>
        </View>

        {/* Autonomous Omnichannel AI Chatbot Card (WhatsApp + Email + Calls) */}
        <View
          style={{
            backgroundColor: colors.secondarySystemBackground,
            borderRadius: 16,
            borderCurve: 'continuous',
            padding: 15,
            gap: 10,
            boxShadow: '0 2px 10px rgba(22, 163, 74, 0.12)',
          }}
        >
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
              <AppIcon sf="message.and.waveform.fill" md="forum" size={20} color={colors.brandWhatsApp} />
              <Text style={{ color: colors.label, fontSize: 16, fontWeight: '800' }}>
                AI Chatbot: WhatsApp · Mail · Calls
              </Text>
            </View>
            <View
              style={{
                backgroundColor: colors.brandWhatsAppSoft,
                paddingHorizontal: 8,
                paddingVertical: 3,
                borderRadius: 999,
              }}
            >
              <Text style={{ color: colors.brandWhatsApp, fontSize: 11, fontWeight: '700' }}>
                {config.autonomousZeroHumanMode ? 'ZERO-HUMAN AI' : 'MANUAL'}
              </Text>
            </View>
          </View>

          <Text style={{ color: colors.secondaryLabel, fontSize: 13, lineHeight: 19 }}>
            100% autonomous AI handles incoming WhatsApp chats, client Emails, and +39 351 060 9144 Calls in Italian/English, books free surveys, and triggers Retell callbacks with zero human intervention ({chatbotMessages.length} handled messages).
          </Text>

          <Pressable
            onPress={() => router.push('/calls')}
            style={{
              backgroundColor: colors.brandWhatsApp,
              paddingVertical: 11,
              borderRadius: 11,
              alignItems: 'center',
              flexDirection: 'row',
              justifyContent: 'center',
              gap: 6,
            }}
          >
            <AppIcon sf="bubble.left.and.bubble.right.fill" md="chat" size={16} color="#FFFFFF" />
            <Text style={{ color: '#FFFFFF', fontSize: 13, fontWeight: '700' }}>
              Open AI Chatbot Inbox & Live Tester
            </Text>
          </Pressable>
        </View>

        {/* Inbound +39 351 060 9144 & Unattended Cloud Info */}
        <View
          style={{
            backgroundColor: colors.secondarySystemBackground,
            borderRadius: 16,
            borderCurve: 'continuous',
            padding: 14,
            gap: 8,
            boxShadow: '0 1px 4px rgba(0,0,0,0.05)',
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <AppIcon sf="antenna.radiowaves.left.and.right" md="cell-tower" size={18} color={colors.brandEmerald} />
            <Text style={{ color: colors.label, fontSize: 15, fontWeight: '700' }}>
              Inbound & Unattended Calling Status
            </Text>
          </View>
          <Text style={{ color: colors.secondaryLabel, fontSize: 13, lineHeight: 19 }}>
            When clients call {TF_ENERGY_COMPANY.primaryReceivingNumber} or when the 24/7 Cloud Cron runs while your phone is inactive, Retell AI answers in Italian first (switching to English automatically), saves every Q&A answer to Cloud DB + Excel, and dispatches WhatsApp follow-ups on YES.
          </Text>
          <Text selectable style={{ color: colors.tertiaryLabel, fontSize: 12 }}>
            Cloud DB: {config.supabaseUrl ? 'Connected to Supabase' : 'Local SQLite + Ready for Supabase in Profile tab'}
          </Text>
        </View>

        {/* Recent Calls */}
        <View style={{ gap: 10 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={{ color: colors.label, fontSize: 16, fontWeight: '700' }}>
              Recent AI Calls & Extracted Answers
            </Text>
            {isBusy ? <ActivityIndicator size="small" color={colors.brandEmerald} /> : null}
          </View>

          {recentCalls.length === 0 ? (
            <View
              style={{
                backgroundColor: colors.secondarySystemBackground,
                padding: 18,
                borderRadius: 14,
                alignItems: 'center',
                gap: 6,
              }}
            >
              <Text style={{ color: colors.secondaryLabel, fontSize: 14 }}>
                No calls recorded yet. Import a CSV or run a Test Call above.
              </Text>
            </View>
          ) : (
            recentCalls.map((call) => (
              <View
                key={call.id}
                style={{
                  backgroundColor: colors.secondarySystemBackground,
                  borderRadius: 14,
                  borderCurve: 'continuous',
                  padding: 14,
                  gap: 6,
                  boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
                }}
              >
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Text style={{ color: colors.label, fontSize: 15, fontWeight: '700' }}>
                    {call.leadName}
                  </Text>
                  <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
                    <LanguageBadge lang={call.languageUsed} />
                    <StatusBadge
                      status={
                        call.outcome === 'visit_booked'
                          ? 'visit_booked'
                          : call.saidYes
                            ? 'interested'
                            : call.outcome === 'dnc'
                              ? 'dnc'
                              : 'not_interested'
                      }
                    />
                  </View>
                </View>
                <Text selectable style={{ color: colors.secondaryLabel, fontSize: 12 }}>
                  {call.direction === 'inbound' ? 'Inbound to +39 351 060 9144' : 'Outbound from +39 351 060 9144'} · {call.phone} · {Object.keys(call.answers).length} Q&A saved
                </Text>
                {call.summary ? (
                  <Text style={{ color: colors.tertiaryLabel, fontSize: 12 }} numberOfLines={2}>
                    {call.summary}
                  </Text>
                ) : null}
              </View>
            ))
          )}
        </View>
      </ScrollView>

      {/* Gemini AI Manager Interactive Sheet */}
      <SheetModal
        visible={geminiSheetOpen}
        title="Gemini AI Operations Manager"
        onClose={() => setGeminiSheetOpen(false)}
      >
        <Text style={{ color: colors.secondaryLabel, fontSize: 13 }}>
          Ask Gemini to audit leads, prioritize calls, check +39 351 060 9144 inbound traffic, or recommend WhatsApp follow-ups.
        </Text>
        <TextInput
          value={geminiPrompt}
          onChangeText={setGeminiPrompt}
          placeholder="e.g. Which clients should we call next & who needs WhatsApp?"
          placeholderTextColor={colors.tertiaryLabel as string}
          style={inputStyle}
        />
        <Pressable
          onPress={async () => {
            await runGeminiMonitor(
              geminiPrompt.trim() ||
                'Give a full monitoring report, next call priority, and WhatsApp follow-up plan.'
            );
          }}
          style={{
            backgroundColor: colors.brandPrimary,
            paddingVertical: 13,
            borderRadius: 12,
            alignItems: 'center',
          }}
        >
          <Text style={{ color: '#FFFFFF', fontSize: 14, fontWeight: '700' }}>
            Run Gemini Command
          </Text>
        </Pressable>

        {geminiReport ? (
          <View style={{ gap: 10 }}>
            <View
              style={{
                backgroundColor: colors.brandPrimarySoft,
                padding: 12,
                borderRadius: 12,
                gap: 4,
              }}
            >
              <Text style={{ color: colors.brandPrimary, fontSize: 12, fontWeight: '800' }}>
                Gemini Response (Health {geminiReport.healthScore}/100)
              </Text>
              <Text selectable style={{ color: colors.label, fontSize: 13 }}>
                {geminiReport.answerToUser || geminiReport.executiveSummary}
              </Text>
            </View>

            {geminiReport.recommendedNextActions.map((act, idx) => (
              <View
                key={idx}
                style={{
                  backgroundColor: colors.tertiarySystemBackground,
                  padding: 10,
                  borderRadius: 10,
                  gap: 2,
                }}
              >
                <Text style={{ color: colors.label, fontSize: 13, fontWeight: '700' }}>
                  {act.title}
                </Text>
                <Text style={{ color: colors.secondaryLabel, fontSize: 12 }}>
                  {act.detail}
                </Text>
              </View>
            ))}
          </View>
        ) : null}
      </SheetModal>

      {/* Simulate / Verify Inbound +39 351 060 9144 or Outbound Bilingual Call */}
      <SheetModal
        visible={testSheetOpen}
        title="Test Call Flow (+39 351 060 9144)"
        onClose={() => setTestSheetOpen(false)}
      >
        <Text style={{ color: colors.secondaryLabel, fontSize: 13 }}>
          Verify how inbound or outbound calls capture Question Bank answers, update Excel, and trigger WhatsApp follow-up on YES.
        </Text>

        <TextInput
          value={testName}
          onChangeText={setTestName}
          placeholder="Client Name"
          placeholderTextColor={colors.tertiaryLabel as string}
          style={inputStyle}
        />
        <TextInput
          value={testPhone}
          onChangeText={setTestPhone}
          placeholder="+39 347..."
          placeholderTextColor={colors.tertiaryLabel as string}
          keyboardType="phone-pad"
          style={inputStyle}
        />

        <View style={{ flexDirection: 'row', gap: 8 }}>
          <ChipButton
            label="Inbound (+39 351...)"
            active={testDirection === 'inbound'}
            onPress={() => setTestDirection('inbound')}
          />
          <ChipButton
            label="Outbound AI"
            active={testDirection === 'outbound'}
            onPress={() => setTestDirection('outbound')}
          />
        </View>

        <View style={{ flexDirection: 'row', gap: 8 }}>
          <ChipButton
            label="Italiano (1st)"
            active={testLang === 'it'}
            onPress={() => setTestLang('it')}
          />
          <ChipButton
            label="English (Switched)"
            active={testLang === 'en'}
            onPress={() => setTestLang('en')}
          />
        </View>

        <View style={{ flexDirection: 'row', gap: 8 }}>
          <ChipButton
            label="Client Said YES (Send WA)"
            active={testSaidYes}
            onPress={() => setTestSaidYes(true)}
          />
          <ChipButton
            label="Not Interested"
            active={!testSaidYes}
            onPress={() => setTestSaidYes(false)}
          />
        </View>

        <Pressable
          onPress={async () => {
            await simulateInboundOrTestCall({
              name: testName,
              phone: testPhone,
              language: testLang,
              saidYes: testSaidYes,
              direction: testDirection,
            });
            setTestSheetOpen(false);
          }}
          style={{
            backgroundColor: colors.brandEmerald,
            paddingVertical: 14,
            borderRadius: 12,
            alignItems: 'center',
          }}
        >
          <Text style={{ color: '#FFFFFF', fontSize: 15, fontWeight: '700' }}>
            Run & Save Q&A + Excel
          </Text>
        </Pressable>
      </SheetModal>
    </View>
  );
}

function ActionTile({
  sf,
  md,
  title,
  subtitle,
  tint,
  onPress,
}: {
  sf: React.ComponentProps<typeof AppIcon>['sf'];
  md: React.ComponentProps<typeof AppIcon>['md'];
  title: string;
  subtitle: string;
  tint: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => ({
        flex: 1,
        minWidth: 155,
        backgroundColor: colors.secondarySystemBackground,
        borderRadius: 14,
        borderCurve: 'continuous',
        padding: 13,
        gap: 6,
        opacity: pressed ? 0.78 : 1,
        boxShadow: '0 1px 4px rgba(0,0,0,0.05)',
      })}
    >
      <View
        style={{
          width: 34,
          height: 34,
          borderRadius: 10,
          backgroundColor: `${tint}20`,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <AppIcon sf={sf} md={md} size={18} color={tint} />
      </View>
      <Text style={{ color: colors.label, fontSize: 14, fontWeight: '700' }}>
        {title}
      </Text>
      <Text style={{ color: colors.tertiaryLabel, fontSize: 11 }}>{subtitle}</Text>
    </Pressable>
  );
}

function ChipButton({
  label,
  active,
  onPress,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={{
        flex: 1,
        paddingVertical: 9,
        paddingHorizontal: 10,
        borderRadius: 10,
        backgroundColor: active ? colors.brandEmerald : colors.tertiarySystemBackground,
        alignItems: 'center',
      }}
    >
      <Text
        style={{
          color: active ? '#FFFFFF' : (colors.label as string),
          fontSize: 12,
          fontWeight: '700',
        }}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const inputStyle = {
  backgroundColor: colors.tertiarySystemBackground,
  color: colors.label,
  borderRadius: 10,
  paddingHorizontal: 12,
  paddingVertical: 10,
  fontSize: 14,
} as const;
