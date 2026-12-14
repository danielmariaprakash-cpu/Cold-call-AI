import {
  Pressable,
  ScrollView,
  Text,
  View,
  useColorScheme,
} from 'react-native';

import { AppIcon } from '@/components/app-icon';
import { useCrm } from '@/hooks/use-crm-store';
import { colors } from '@/theme/colors';

export default function ExcelAndCloudScreen() {
  useColorScheme();
  const {
    leads,
    calls,
    followupLogs,
    chatbotMessages,
    excelMeta,
    config,
    isBusy,
    exportExcel,
    syncWithCloud,
    importCsvFromPicker,
  } = useCrm();

  return (
    <View style={{ flex: 1, backgroundColor: colors.systemBackground }}>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{
          padding: 16,
          paddingTop: 16,
          paddingBottom: 40,
          gap: 14,
        }}
      >
        <Text style={{ color: colors.label, fontSize: 22, fontWeight: '800' }}>
          Excel (.xlsx) & Cloud Database
        </Text>

        {/* Excel Workbook Card */}
        <View
          style={{
            backgroundColor: colors.secondarySystemBackground,
            borderRadius: 16,
            borderCurve: 'continuous',
            padding: 16,
            gap: 10,
            boxShadow: '0 1px 4px rgba(0,0,0,0.06)',
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <AppIcon sf="doc.richtext.fill" md="description" size={22} color={colors.brandEmerald} />
            <View style={{ flex: 1 }}>
              <Text style={{ color: colors.label, fontSize: 16, fontWeight: '800' }}>
                In-App Excel File: tf_energy_cold_calls.xlsx
              </Text>
              <Text style={{ color: colors.secondaryLabel, fontSize: 12 }}>
                Auto-saved inside the app whenever leads, calls, or Q&A answers update.
              </Text>
            </View>
          </View>

          <Text selectable style={{ color: colors.tertiaryLabel, fontSize: 11 }}>
            Saved Path: {excelMeta?.fileUri || 'Pending generation'}
            {'\n'}Sheets: Clients_Leads ({leads.length}) · Call_QA_Answers ({calls.length}) · WhatsApp_Followups ({followupLogs.length}) · AI_Chatbot_Inbox ({chatbotMessages.length})
          </Text>

          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            <Pressable
              onPress={() => void exportExcel()}
              disabled={isBusy}
              style={{
                flex: 1,
                minWidth: 140,
                backgroundColor: colors.brandEmerald,
                paddingVertical: 12,
                paddingHorizontal: 14,
                borderRadius: 12,
                flexDirection: 'row',
                justifyContent: 'center',
                alignItems: 'center',
                gap: 6,
              }}
            >
              <AppIcon sf="square.and.arrow.up" md="share" size={16} color="#FFFFFF" />
              <Text style={{ color: '#FFFFFF', fontSize: 13, fontWeight: '700' }}>
                Save & Share .xlsx
              </Text>
            </Pressable>

            <Pressable
              onPress={() => void importCsvFromPicker()}
              disabled={isBusy}
              style={{
                flex: 1,
                minWidth: 140,
                backgroundColor: colors.brandIndigo,
                paddingVertical: 12,
                paddingHorizontal: 14,
                borderRadius: 12,
                flexDirection: 'row',
                justifyContent: 'center',
                alignItems: 'center',
                gap: 6,
              }}
            >
              <AppIcon sf="doc.badge.plus" md="upload-file" size={16} color="#FFFFFF" />
              <Text style={{ color: '#FFFFFF', fontSize: 13, fontWeight: '700' }}>
                Connect CSV File
              </Text>
            </Pressable>
          </View>
        </View>

        {/* Cloud Database Sync Card */}
        <View
          style={{
            backgroundColor: colors.secondarySystemBackground,
            borderRadius: 16,
            borderCurve: 'continuous',
            padding: 16,
            gap: 10,
            boxShadow: '0 1px 4px rgba(0,0,0,0.06)',
          }}
        >
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={{ color: colors.label, fontSize: 16, fontWeight: '800' }}>
              Cloud Database Access (Supabase)
            </Text>
            <View
              style={{
                backgroundColor: config.supabaseUrl
                  ? colors.brandEmeraldSoft
                  : colors.brandAmberSoft,
                paddingHorizontal: 8,
                paddingVertical: 3,
                borderRadius: 999,
              }}
            >
              <Text
                style={{
                  color: config.supabaseUrl ? colors.brandEmerald : colors.brandAmber,
                  fontSize: 11,
                  fontWeight: '700',
                }}
              >
                {config.supabaseUrl ? 'CONNECTED' : 'LOCAL SQLITE'}
              </Text>
            </View>
          </View>

          <Text style={{ color: colors.secondaryLabel, fontSize: 13 }}>
            All leads, call recordings, structured Q&A answers, and secure profile documents sync two-way with Supabase Postgres so 24/7 background calling works even when your mobile app is closed.
          </Text>

          <Pressable
            onPress={() => void syncWithCloud()}
            disabled={isBusy}
            style={{
              backgroundColor: colors.brandAmber,
              paddingVertical: 12,
              borderRadius: 12,
              flexDirection: 'row',
              justifyContent: 'center',
              alignItems: 'center',
              gap: 6,
            }}
          >
            <AppIcon sf="arrow.triangle.2.circlepath" md="cloud-sync" size={16} color="#FFFFFF" />
            <Text style={{ color: '#FFFFFF', fontSize: 13, fontWeight: '700' }}>
              Sync Now with Cloud DB
            </Text>
          </Pressable>
        </View>

        {/* Live Spreadsheet Table Preview */}
        <View
          style={{
            backgroundColor: colors.secondarySystemBackground,
            borderRadius: 16,
            borderCurve: 'continuous',
            padding: 14,
            gap: 8,
            boxShadow: '0 1px 4px rgba(0,0,0,0.06)',
          }}
        >
          <Text style={{ color: colors.label, fontSize: 15, fontWeight: '800' }}>
            Live Excel Sheet Preview (Clients_Leads)
          </Text>

          <ScrollView horizontal showsHorizontalScrollIndicator>
            <View style={{ gap: 2 }}>
              <View
                style={{
                  flexDirection: 'row',
                  backgroundColor: '#0B8A5F',
                  paddingVertical: 8,
                  paddingHorizontal: 10,
                  borderRadius: 8,
                }}
              >
                <Text style={colHeader(140)}>Client Name</Text>
                <Text style={colHeader(130)}>Phone</Text>
                <Text style={colHeader(55)}>Lang</Text>
                <Text style={colHeader(110)}>Status</Text>
                <Text style={colHeader(60)}>Score</Text>
                <Text style={colHeader(95)}>WhatsApp</Text>
              </View>

              {leads.slice(0, 20).map((l, idx) => (
                <View
                  key={l.id}
                  style={{
                    flexDirection: 'row',
                    paddingVertical: 8,
                    paddingHorizontal: 10,
                    backgroundColor:
                      idx % 2 === 0
                        ? (colors.tertiarySystemBackground as string)
                        : 'transparent',
                    borderRadius: 6,
                  }}
                >
                  <Text selectable style={colCell(140)} numberOfLines={1}>
                    {l.name}
                  </Text>
                  <Text selectable style={colCell(130)} numberOfLines={1}>
                    {l.phone}
                  </Text>
                  <Text style={colCell(55)}>{l.preferredLanguage.toUpperCase()}</Text>
                  <Text style={colCell(110)} numberOfLines={1}>
                    {l.status}
                  </Text>
                  <Text style={colCell(60)}>{l.interestScore ?? '-'}</Text>
                  <Text
                    style={[
                      colCell(95),
                      {
                        color: l.whatsappSent
                          ? colors.brandWhatsApp
                          : (colors.tertiaryLabel as string),
                        fontWeight: '700',
                      },
                    ]}
                  >
                    {l.whatsappSent ? 'Sent' : 'Pending'}
                  </Text>
                </View>
              ))}
            </View>
          </ScrollView>
        </View>

        {/* WhatsApp Follow-up Log */}
        <View style={{ gap: 8 }}>
          <Text style={{ color: colors.label, fontSize: 16, fontWeight: '800' }}>
            WhatsApp & Email Follow-Up Log ({followupLogs.length})
          </Text>
          {followupLogs.length === 0 ? (
            <Text style={{ color: colors.tertiaryLabel, fontSize: 13 }}>
              No follow-up messages dispatched yet. When a client says YES, WhatsApp follow-up is sent automatically.
            </Text>
          ) : (
            followupLogs.slice(0, 10).map((log) => (
              <View
                key={log.id}
                style={{
                  backgroundColor: colors.secondarySystemBackground,
                  borderRadius: 12,
                  padding: 12,
                  gap: 4,
                }}
              >
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <Text selectable style={{ color: colors.label, fontSize: 13, fontWeight: '700' }}>
                    {log.phone} ({log.language.toUpperCase()})
                  </Text>
                  <Text style={{ color: colors.brandWhatsApp, fontSize: 11, fontWeight: '700' }}>
                    {log.channel} · {log.status}
                  </Text>
                </View>
                <Text selectable style={{ color: colors.secondaryLabel, fontSize: 12 }}>
                  {log.messageBody}
                </Text>
              </View>
            ))
          )}
        </View>
      </ScrollView>
    </View>
  );
}

function colHeader(width: number) {
  return {
    width,
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700' as const,
  };
}

function colCell(width: number) {
  return {
    width,
    color: colors.label,
    fontSize: 12,
    fontVariant: ['tabular-nums' as const],
  };
}
