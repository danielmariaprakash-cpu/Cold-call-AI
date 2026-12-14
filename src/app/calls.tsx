import { useMemo, useState } from 'react';
import {
  FlatList,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
  useColorScheme,
} from 'react-native';

import { AppIcon } from '@/components/app-icon';
import { SheetModal } from '@/components/sheet-modal';
import { LanguageBadge, StatusBadge } from '@/components/status-badge';
import { TF_ENERGY_QUESTION_BANK } from '@/constants/tf-energy-kb';
import { useCrm } from '@/hooks/use-crm-store';
import { colors } from '@/theme/colors';
import type { CallRecord, ChatbotChannel } from '@/types/crm';

export default function CallsScreen() {
  useColorScheme();
  const {
    calls,
    leads,
    chatbotMessages,
    sendWhatsAppFollowup,
    analyzeCallWithGemini,
    sendAutonomousChatMessage,
    isBusy,
  } = useCrm();
  const [tab, setTab] = useState<'chat' | 'logs' | 'script'>('chat');
  const [channelFilter, setChannelFilter] = useState<'all' | ChatbotChannel>('all');
  const [selectedCall, setSelectedCall] = useState<CallRecord | null>(null);

  const [simChannel, setSimChannel] = useState<ChatbotChannel>('whatsapp');
  const [simName, setSimName] = useState('Luca Rossi');
  const [simPhone, setSimPhone] = useState('+39 348 556 7788');
  const [simEmail, setSimEmail] = useState('luca.rossi@example.it');
  const [simSubject, setSimSubject] = useState('Info Fotovoltaico €99/mese');
  const [simBody, setSimBody] = useState(
    'Salve, ho una casa a Padova. Confermo interesse per il fotovoltaico con accumulo: possiamo fissare un sopralluogo domani?'
  );

  const filteredMessages = useMemo(() => {
    if (channelFilter === 'all') return chatbotMessages;
    return chatbotMessages.filter((m) => m.channel === channelFilter);
  }, [channelFilter, chatbotMessages]);

  const groupedQuestions = useMemo(() => {
    const sections = new Map<number, typeof TF_ENERGY_QUESTION_BANK>();
    for (const q of TF_ENERGY_QUESTION_BANK) {
      const existing = sections.get(q.sectionNumber) ?? [];
      existing.push(q);
      sections.set(q.sectionNumber, existing);
    }
    return Array.from(sections.entries());
  }, []);

  return (
    <View style={{ flex: 1, backgroundColor: colors.systemBackground }}>
      {tab === 'chat' ? (
        <FlatList
          data={filteredMessages}
          keyExtractor={(item) => item.id}
          contentInsetAdjustmentBehavior="automatic"
          contentContainerStyle={{
            padding: 16,
            paddingTop: 16,
            paddingBottom: 40,
            gap: 10,
          }}
          ListHeaderComponent={
            <View style={{ gap: 12, marginBottom: 4 }}>
              <Text style={{ color: colors.label, fontSize: 22, fontWeight: '800' }}>
                Autonomous AI Chatbot ({chatbotMessages.length})
              </Text>
              <SegmentHeader tab={tab} setTab={setTab} />

              <View
                style={{
                  backgroundColor: colors.secondarySystemBackground,
                  borderRadius: 16,
                  borderCurve: 'continuous',
                  padding: 14,
                  gap: 10,
                  boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
                }}
              >
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Text style={{ color: colors.label, fontSize: 15, fontWeight: '800' }}>
                    Zero-Human Client Handler
                  </Text>
                  <View
                    style={{
                      backgroundColor: colors.brandWhatsAppSoft,
                      paddingHorizontal: 8,
                      paddingVertical: 3,
                      borderRadius: 999,
                    }}
                  >
                    <Text style={{ color: colors.brandWhatsApp, fontSize: 11, fontWeight: '700' }}>
                      WA · MAIL · CALLS
                    </Text>
                  </View>
                </View>

                <Text style={{ color: colors.secondaryLabel, fontSize: 12, lineHeight: 17 }}>
                  Every incoming WhatsApp message, Email, or Call on +39 351 060 9144 is answered automatically by AI (Italian first → English auto-switch) with zero human input. Test any channel live:
                </Text>

                <View style={{ flexDirection: 'row', gap: 6 }}>
                  {(['whatsapp', 'email', 'call'] as const).map((ch) => (
                    <Pressable
                      key={ch}
                      onPress={() => setSimChannel(ch)}
                      style={{
                        flex: 1,
                        paddingVertical: 8,
                        borderRadius: 10,
                        backgroundColor:
                          simChannel === ch ? colors.brandPrimary : colors.tertiarySystemBackground,
                        alignItems: 'center',
                      }}
                    >
                      <Text
                        style={{
                          color: simChannel === ch ? '#FFFFFF' : (colors.label as string),
                          fontSize: 12,
                          fontWeight: '700',
                        }}
                      >
                        {ch === 'whatsapp' ? 'WhatsApp' : ch === 'email' ? 'Email' : 'Missed Call'}
                      </Text>
                    </Pressable>
                  ))}
                </View>

                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <TextInput
                    value={simName}
                    onChangeText={setSimName}
                    placeholder="Client Name"
                    placeholderTextColor={colors.tertiaryLabel as string}
                    style={{
                      flex: 1,
                      backgroundColor: colors.tertiarySystemBackground,
                      color: colors.label,
                      borderRadius: 10,
                      padding: 10,
                      fontSize: 13,
                    }}
                  />
                  <TextInput
                    value={simChannel === 'email' ? simEmail : simPhone}
                    onChangeText={simChannel === 'email' ? setSimEmail : setSimPhone}
                    placeholder={simChannel === 'email' ? 'client@email.it' : '+39...'}
                    placeholderTextColor={colors.tertiaryLabel as string}
                    style={{
                      flex: 1,
                      backgroundColor: colors.tertiarySystemBackground,
                      color: colors.label,
                      borderRadius: 10,
                      padding: 10,
                      fontSize: 13,
                    }}
                  />
                </View>

                {simChannel === 'email' ? (
                  <TextInput
                    value={simSubject}
                    onChangeText={setSimSubject}
                    placeholder="Email Subject"
                    placeholderTextColor={colors.tertiaryLabel as string}
                    style={{
                      backgroundColor: colors.tertiarySystemBackground,
                      color: colors.label,
                      borderRadius: 10,
                      padding: 10,
                      fontSize: 13,
                    }}
                  />
                ) : null}

                <TextInput
                  value={simBody}
                  onChangeText={setSimBody}
                  placeholder="Incoming client message in Italian or English..."
                  placeholderTextColor={colors.tertiaryLabel as string}
                  multiline
                  style={{
                    backgroundColor: colors.tertiarySystemBackground,
                    color: colors.label,
                    borderRadius: 10,
                    padding: 10,
                    fontSize: 13,
                    minHeight: 58,
                  }}
                />

                <Pressable
                  disabled={isBusy}
                  onPress={() =>
                    void sendAutonomousChatMessage({
                      channel: simChannel,
                      senderName: simName,
                      senderPhone: simPhone,
                      senderEmail: simEmail,
                      subject: simSubject,
                      messageBody: simBody,
                    })
                  }
                  style={{
                    backgroundColor: colors.brandWhatsApp,
                    paddingVertical: 11,
                    borderRadius: 11,
                    alignItems: 'center',
                  }}
                >
                  <Text style={{ color: '#FFFFFF', fontSize: 13, fontWeight: '800' }}>
                    Process & Auto-Reply via AI (Zero Human Input)
                  </Text>
                </Pressable>
              </View>

              <View style={{ flexDirection: 'row', gap: 6 }}>
                {(['all', 'whatsapp', 'email', 'call'] as const).map((f) => (
                  <Pressable
                    key={f}
                    onPress={() => setChannelFilter(f)}
                    style={{
                      paddingHorizontal: 12,
                      paddingVertical: 6,
                      borderRadius: 999,
                      backgroundColor:
                        channelFilter === f ? colors.brandPrimary : colors.secondarySystemBackground,
                    }}
                  >
                    <Text
                      style={{
                        color: channelFilter === f ? '#FFFFFF' : (colors.secondaryLabel as string),
                        fontSize: 12,
                        fontWeight: '700',
                      }}
                    >
                      {f === 'all' ? 'All Channels' : f.toUpperCase()}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>
          }
          renderItem={({ item }) => (
            <View
              style={{
                backgroundColor: colors.secondarySystemBackground,
                borderRadius: 14,
                borderCurve: 'continuous',
                padding: 13,
                gap: 6,
                borderLeftWidth: 4,
                borderLeftColor:
                  item.direction === 'outbound'
                    ? colors.brandWhatsApp
                    : item.channel === 'email'
                      ? colors.brandViolet
                      : colors.brandPrimary,
                boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
              }}
            >
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <Text style={{ color: colors.label, fontSize: 14, fontWeight: '800', flex: 1 }} numberOfLines={1}>
                  {item.direction === 'inbound' ? `Client: ${item.leadName}` : `AI Auto-Reply → ${item.leadName}`}
                </Text>
                <View style={{ flexDirection: 'row', gap: 5, alignItems: 'center' }}>
                  <LanguageBadge lang={item.language} />
                  <View
                    style={{
                      backgroundColor: colors.tertiarySystemBackground,
                      paddingHorizontal: 7,
                      paddingVertical: 2,
                      borderRadius: 6,
                    }}
                  >
                    <Text style={{ color: colors.secondaryLabel, fontSize: 10, fontWeight: '700' }}>
                      {item.channel.toUpperCase()}
                    </Text>
                  </View>
                </View>
              </View>

              {item.subject ? (
                <Text style={{ color: colors.brandIndigo, fontSize: 12, fontWeight: '700' }}>
                  {item.subject}
                </Text>
              ) : null}

              <Text selectable style={{ color: colors.label, fontSize: 13, lineHeight: 18 }}>
                {item.body}
              </Text>

              {item.actionsTaken.length > 0 ? (
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 5, marginTop: 2 }}>
                  {item.actionsTaken.map((act, idx) => (
                    <View
                      key={idx}
                      style={{
                        backgroundColor: colors.brandEmeraldSoft,
                        paddingHorizontal: 8,
                        paddingVertical: 3,
                        borderRadius: 999,
                      }}
                    >
                      <Text style={{ color: colors.brandEmerald, fontSize: 10, fontWeight: '700' }}>
                        ✓ {act}
                      </Text>
                    </View>
                  ))}
                </View>
              ) : null}
            </View>
          )}
        />
      ) : tab === 'logs' ? (
        <FlatList
          data={calls}
          keyExtractor={(item) => item.id}
          contentInsetAdjustmentBehavior="automatic"
          contentContainerStyle={{
            padding: 16,
            paddingTop: 16,
            paddingBottom: 40,
            gap: 10,
          }}
          ListHeaderComponent={
            <View style={{ gap: 10, marginBottom: 4 }}>
              <Text style={{ color: colors.label, fontSize: 22, fontWeight: '800' }}>
                AI Calls & Saved Answers ({calls.length})
              </Text>
              <SegmentHeader tab={tab} setTab={setTab} />
            </View>
          }
          ListEmptyComponent={
            <View
              style={{
                backgroundColor: colors.secondarySystemBackground,
                padding: 24,
                borderRadius: 16,
                alignItems: 'center',
                gap: 6,
              }}
            >
              <Text style={{ color: colors.label, fontSize: 15, fontWeight: '700' }}>
                No calls recorded yet
              </Text>
              <Text style={{ color: colors.secondaryLabel, fontSize: 13, textAlign: 'center' }}>
                Outbound calls and inbound calls to +39 351 060 9144 will appear here with all extracted Q&A answers.
              </Text>
            </View>
          }
          renderItem={({ item }) => (
            <Pressable
              onPress={() => setSelectedCall(item)}
              style={({ pressed }) => ({
                backgroundColor: colors.secondarySystemBackground,
                borderRadius: 14,
                borderCurve: 'continuous',
                padding: 14,
                gap: 6,
                opacity: pressed ? 0.8 : 1,
                boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
              })}
            >
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 }}>
                  <AppIcon
                    sf={item.direction === 'inbound' ? 'phone.arrow.down.left.fill' : 'phone.arrow.up.right.fill'}
                    md={item.direction === 'inbound' ? 'call-received' : 'call-made'}
                    size={16}
                    color={item.direction === 'inbound' ? colors.brandIndigo : colors.brandEmerald}
                  />
                  <Text style={{ color: colors.label, fontSize: 15, fontWeight: '700' }} numberOfLines={1}>
                    {item.leadName}
                  </Text>
                </View>
                <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
                  <LanguageBadge lang={item.languageUsed} />
                  <StatusBadge
                    status={
                      item.outcome === 'visit_booked'
                        ? 'visit_booked'
                        : item.saidYes
                          ? 'interested'
                          : item.outcome === 'dnc'
                            ? 'dnc'
                            : 'not_interested'
                    }
                  />
                </View>
              </View>

              <Text selectable style={{ color: colors.secondaryLabel, fontSize: 12 }}>
                {item.direction === 'inbound' ? 'Inbound → +39 351 060 9144' : 'Outbound ← +39 351 060 9144'} · {item.phone} · {item.durationSeconds}s
              </Text>

              <Text style={{ color: colors.tertiaryLabel, fontSize: 12 }} numberOfLines={2}>
                {item.summary || 'Tap to view extracted Question Bank answers & transcript.'}
              </Text>

              <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 2 }}>
                <Text style={{ color: colors.brandIndigo, fontSize: 11, fontWeight: '700' }}>
                  {Object.keys(item.answers).length} Q&A Answers Saved
                </Text>
                <Text style={{ color: item.whatsappDispatched ? colors.brandWhatsApp : colors.tertiaryLabel, fontSize: 11, fontWeight: '700' }}>
                  {item.whatsappDispatched ? 'WhatsApp Follow-up Sent' : 'No WhatsApp Sent'}
                </Text>
              </View>
            </Pressable>
          )}
        />
      ) : (
        <ScrollView
          contentInsetAdjustmentBehavior="automatic"
          contentContainerStyle={{
            padding: 16,
            paddingTop: 16,
            paddingBottom: 40,
            gap: 12,
          }}
        >
          <Text style={{ color: colors.label, fontSize: 22, fontWeight: '800' }}>
            TF ENERGY Question Bank ({TF_ENERGY_QUESTION_BANK.length})
          </Text>
          <SegmentHeader tab={tab} setTab={setTab} />

          <View
            style={{
              backgroundColor: colors.brandEmeraldSoft,
              padding: 12,
              borderRadius: 12,
            }}
          >
            <Text style={{ color: colors.brandEmerald, fontSize: 12, fontWeight: '700' }}>
              Retell Female AI Rule: Always starts in Italiano (1st preference) and automatically switches to English if the client speaks English.
            </Text>
          </View>

          {groupedQuestions.map(([secNum, items]) => (
            <View
              key={secNum}
              style={{
                backgroundColor: colors.secondarySystemBackground,
                borderRadius: 16,
                borderCurve: 'continuous',
                padding: 14,
                gap: 10,
                boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
              }}
            >
              <Text style={{ color: colors.brandEmerald, fontSize: 14, fontWeight: '800' }}>
                {secNum}. {items[0].sectionTitleIt} / {items[0].sectionTitleEn}
              </Text>
              {items.map((q) => (
                <View
                  key={q.id}
                  style={{
                    borderTopWidth: 1,
                    borderTopColor: colors.separator as string,
                    paddingTop: 8,
                    gap: 3,
                  }}
                >
                  <Text style={{ color: colors.label, fontSize: 13, fontWeight: '600' }}>
                    [{q.id}] IT: {q.italian}
                  </Text>
                  <Text style={{ color: colors.secondaryLabel, fontSize: 12 }}>
                    EN: {q.english}
                  </Text>
                </View>
              ))}
            </View>
          ))}
        </ScrollView>
      )}

      {/* Call Detail + All Q&A Answers Sheet */}
      <SheetModal
        visible={selectedCall !== null}
        title={selectedCall ? `${selectedCall.leadName} · Q&A` : 'Call Details'}
        onClose={() => setSelectedCall(null)}
      >
        {selectedCall ? (
          <View style={{ gap: 12 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={{ color: colors.label, fontSize: 18, fontWeight: '800' }}>
                {selectedCall.leadName}
              </Text>
              <LanguageBadge lang={selectedCall.languageUsed} />
            </View>

            <Text selectable style={{ color: colors.secondaryLabel, fontSize: 13 }}>
              {selectedCall.direction.toUpperCase()} · {selectedCall.phone} · Voice: {selectedCall.voiceId} (Female)
            </Text>

            {selectedCall.summary ? (
              <View
                style={{
                  backgroundColor: colors.brandEmeraldSoft,
                  padding: 12,
                  borderRadius: 12,
                  gap: 4,
                }}
              >
                <Text style={{ color: colors.brandEmerald, fontSize: 12, fontWeight: '800' }}>
                  AI Call Summary
                </Text>
                <Text selectable style={{ color: colors.label, fontSize: 13 }}>
                  {selectedCall.summary}
                </Text>
              </View>
            ) : null}

            <Text style={{ color: colors.label, fontSize: 15, fontWeight: '800' }}>
              Saved Question & Answer Breakdown
            </Text>

            {Object.keys(selectedCall.answers).length === 0 ? (
              <Text style={{ color: colors.tertiaryLabel, fontSize: 13 }}>
                Waiting for Retell post-call analysis webhook...
              </Text>
            ) : (
              Object.entries(selectedCall.answers).map(([key, answer]) => {
                const matchedQ = TF_ENERGY_QUESTION_BANK.find(
                  (q) => q.id === key || q.fieldKey === key
                );
                return (
                  <View
                    key={key}
                    style={{
                      backgroundColor: colors.tertiarySystemBackground,
                      padding: 10,
                      borderRadius: 10,
                      gap: 3,
                    }}
                  >
                    <Text style={{ color: colors.secondaryLabel, fontSize: 11, fontWeight: '700' }}>
                      {matchedQ
                        ? `[${matchedQ.id}] ${
                            selectedCall.languageUsed === 'en'
                              ? matchedQ.english
                              : matchedQ.italian
                          }`
                        : key}
                    </Text>
                    <Text selectable style={{ color: colors.label, fontSize: 13, fontWeight: '600' }}>
                      {answer}
                    </Text>
                  </View>
                );
              })
            )}

            {selectedCall.transcript ? (
              <View style={{ gap: 4 }}>
                <Text style={{ color: colors.label, fontSize: 14, fontWeight: '800' }}>
                  Call Transcript
                </Text>
                <Text
                  selectable
                  style={{
                    color: colors.secondaryLabel,
                    fontSize: 12,
                    backgroundColor: colors.tertiarySystemBackground,
                    padding: 10,
                    borderRadius: 10,
                  }}
                >
                  {selectedCall.transcript}
                </Text>
              </View>
            ) : null}

            <Pressable
              onPress={async () => {
                const updated = await analyzeCallWithGemini(selectedCall);
                if (updated) setSelectedCall(updated);
              }}
              disabled={isBusy}
              style={{
                backgroundColor: colors.brandPrimary,
                paddingVertical: 12,
                borderRadius: 12,
                alignItems: 'center',
              }}
            >
              <Text style={{ color: '#FFFFFF', fontSize: 14, fontWeight: '700' }}>
                Verify & Enrich Q&A with Gemini AI
              </Text>
            </Pressable>

            <Pressable
              onPress={async () => {
                const matchedLead =
                  leads.find((l) => l.phone === selectedCall.phone) ?? {
                    id: selectedCall.leadId || `lead_${selectedCall.phone.replace(/\D/g, '')}`,
                    name: selectedCall.leadName,
                    phone: selectedCall.phone,
                    email: selectedCall.answers['9.5'] || selectedCall.answers.customer_email || '',
                    city: '',
                    address: selectedCall.answers['9.3'] || '',
                    projectInterest: 'Fotovoltaico + Accumulo',
                    source: 'Call Log',
                    preferredLanguage: selectedCall.languageUsed,
                    status: selectedCall.saidYes ? 'interested' : 'callback',
                    attempts: 1,
                    lastAttemptAt: selectedCall.startedAt,
                    callbackAt: null,
                    visitDatetime: selectedCall.answers['9.2'] || null,
                    interestScore: null,
                    whatsappSent: selectedCall.whatsappDispatched,
                    emailSent: selectedCall.emailDispatched,
                    notes: selectedCall.summary,
                    createdAt: selectedCall.startedAt,
                    updatedAt: selectedCall.startedAt,
                    syncedToCloud: false,
                  };
                setSelectedCall(null);
                await sendWhatsAppFollowup(matchedLead);
              }}
              style={{
                backgroundColor: colors.brandWhatsApp,
                paddingVertical: 13,
                borderRadius: 12,
                alignItems: 'center',
              }}
            >
              <Text style={{ color: '#FFFFFF', fontSize: 14, fontWeight: '700' }}>
                Send WhatsApp Follow-Up ({selectedCall.languageUsed.toUpperCase()})
              </Text>
            </Pressable>
          </View>
        ) : null}
      </SheetModal>
    </View>
  );
}

function SegmentHeader({
  tab,
  setTab,
}: {
  tab: 'chat' | 'logs' | 'script';
  setTab: (next: 'chat' | 'logs' | 'script') => void;
}) {
  return (
    <View
      style={{
        flexDirection: 'row',
        backgroundColor: colors.secondarySystemBackground,
        padding: 4,
        borderRadius: 12,
        gap: 4,
      }}
    >
      <Pressable
        onPress={() => setTab('chat')}
        style={{
          flex: 1,
          paddingVertical: 8,
          borderRadius: 9,
          backgroundColor: tab === 'chat' ? colors.brandPrimary : 'transparent',
          alignItems: 'center',
        }}
      >
        <Text
          style={{
            color: tab === 'chat' ? '#FFFFFF' : (colors.secondaryLabel as string),
            fontSize: 12,
            fontWeight: '700',
          }}
        >
          AI Chatbot
        </Text>
      </Pressable>
      <Pressable
        onPress={() => setTab('logs')}
        style={{
          flex: 1,
          paddingVertical: 8,
          borderRadius: 9,
          backgroundColor: tab === 'logs' ? colors.brandEmerald : 'transparent',
          alignItems: 'center',
        }}
      >
        <Text
          style={{
            color: tab === 'logs' ? '#FFFFFF' : (colors.secondaryLabel as string),
            fontSize: 12,
            fontWeight: '700',
          }}
        >
          Call Logs
        </Text>
      </Pressable>
      <Pressable
        onPress={() => setTab('script')}
        style={{
          flex: 1,
          paddingVertical: 8,
          borderRadius: 9,
          backgroundColor: tab === 'script' ? colors.brandEmerald : 'transparent',
          alignItems: 'center',
        }}
      >
        <Text
          style={{
            color: tab === 'script' ? '#FFFFFF' : (colors.secondaryLabel as string),
            fontSize: 12,
            fontWeight: '700',
          }}
        >
          46 Q&As (IT/EN)
        </Text>
      </Pressable>
    </View>
  );
}
