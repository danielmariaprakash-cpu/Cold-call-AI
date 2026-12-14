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
import { useCrm } from '@/hooks/use-crm-store';
import { colors } from '@/theme/colors';
import type { LanguageCode, Lead, LeadStatus } from '@/types/crm';

const FILTERS: Array<{ label: string; value: 'all' | LeadStatus }> = [
  { label: 'All', value: 'all' },
  { label: 'New', value: 'new' },
  { label: 'Survey Booked', value: 'visit_booked' },
  { label: 'Said YES', value: 'interested' },
  { label: 'No Answer', value: 'no_answer' },
  { label: 'DNC', value: 'dnc' },
];

export default function LeadsScreen() {
  useColorScheme();
  const {
    leads,
    config,
    isBusy,
    importCsvFromPicker,
    syncCsvFromUrl,
    addLead,
    updateLeadStatus,
    triggerAiCall,
    sendWhatsAppFollowup,
  } = useCrm();

  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | LeadStatus>('all');
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [addSheetOpen, setAddSheetOpen] = useState(false);

  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newCity, setNewCity] = useState('');
  const [newProject, setNewProject] = useState('Fotovoltaico + Accumulo (€99/mese)');
  const [newLang, setNewLang] = useState<LanguageCode>('it');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return leads.filter((l) => {
      if (filter !== 'all' && l.status !== filter) return false;
      if (!q) return true;
      return (
        l.name.toLowerCase().includes(q) ||
        l.phone.toLowerCase().includes(q) ||
        l.city.toLowerCase().includes(q) ||
        l.projectInterest.toLowerCase().includes(q)
      );
    });
  }, [filter, leads, search]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.systemBackground }}>
      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          padding: 16,
          paddingTop: 16,
          paddingBottom: 40,
          gap: 10,
        }}
        ListHeaderComponent={
          <View style={{ gap: 10, marginBottom: 6 }}>
            <Text style={{ color: colors.label, fontSize: 22, fontWeight: '800' }}>
              Clients & CSV Sync ({leads.length})
            </Text>

            {/* Search Input */}
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                backgroundColor: colors.secondarySystemBackground,
                borderRadius: 12,
                paddingHorizontal: 12,
                gap: 8,
              }}
            >
              <AppIcon sf="magnifyingglass" md="search" size={18} color={colors.tertiaryLabel} />
              <TextInput
                value={search}
                onChangeText={setSearch}
                placeholder="Search name, +39 phone, comune, project..."
                placeholderTextColor={colors.tertiaryLabel as string}
                style={{
                  flex: 1,
                  paddingVertical: 11,
                  color: colors.label,
                  fontSize: 14,
                }}
              />
            </View>

            {/* CSV & Add Buttons */}
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              <Pressable
                onPress={() => void importCsvFromPicker()}
                disabled={isBusy}
                style={pillBtn(colors.brandIndigo)}
              >
                <AppIcon sf="doc.badge.plus" md="upload-file" size={15} color="#FFFFFF" />
                <Text style={pillText}>Import CSV File</Text>
              </Pressable>

              {config.csvAutoSyncUrl ? (
                <Pressable
                  onPress={() => void syncCsvFromUrl()}
                  disabled={isBusy}
                  style={pillBtn(colors.brandAmber)}
                >
                  <AppIcon sf="arrow.clockwise" md="sync" size={15} color="#FFFFFF" />
                  <Text style={pillText}>Sync CSV URL</Text>
                </Pressable>
              ) : null}

              <Pressable
                onPress={() => setAddSheetOpen(true)}
                style={pillBtn(colors.brandEmerald)}
              >
                <AppIcon sf="plus" md="person-add" size={15} color="#FFFFFF" />
                <Text style={pillText}>Add Client</Text>
              </Pressable>
            </View>

            {/* Filter Chips */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 6, paddingVertical: 2 }}
            >
              {FILTERS.map((f) => {
                const active = filter === f.value;
                return (
                  <Pressable
                    key={f.value}
                    onPress={() => setFilter(f.value)}
                    style={{
                      paddingHorizontal: 12,
                      paddingVertical: 6,
                      borderRadius: 999,
                      backgroundColor: active
                        ? colors.brandEmerald
                        : colors.secondarySystemBackground,
                    }}
                  >
                    <Text
                      style={{
                        color: active ? '#FFFFFF' : (colors.secondaryLabel as string),
                        fontSize: 12,
                        fontWeight: '700',
                      }}
                    >
                      {f.label}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        }
        ListEmptyComponent={
          <View
            style={{
              backgroundColor: colors.secondarySystemBackground,
              borderRadius: 16,
              padding: 24,
              alignItems: 'center',
              gap: 8,
            }}
          >
            <Text style={{ color: colors.label, fontSize: 15, fontWeight: '700' }}>
              No matching clients
            </Text>
            <Text style={{ color: colors.secondaryLabel, fontSize: 13, textAlign: 'center' }}>
              Import a CSV file of leads or clear your search filter.
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <Pressable
            onPress={() => setSelectedLead(item)}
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
              <Text style={{ color: colors.label, fontSize: 16, fontWeight: '700', flex: 1 }}>
                {item.name}
              </Text>
              <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
                <LanguageBadge lang={item.preferredLanguage} />
                <StatusBadge status={item.status} />
              </View>
            </View>

            <Text selectable style={{ color: colors.secondaryLabel, fontSize: 13 }}>
              {item.phone} {item.city ? `· ${item.city}` : ''}
            </Text>

            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={{ color: colors.tertiaryLabel, fontSize: 12, flex: 1 }} numberOfLines={1}>
                {item.projectInterest}
              </Text>
              <Text style={{ color: colors.brandWhatsApp, fontSize: 11, fontWeight: '700' }}>
                {item.whatsappSent ? 'WhatsApp Sent' : `Attempts: ${item.attempts}`}
              </Text>
            </View>
          </Pressable>
        )}
      />

      {/* Client Detail Sheet */}
      <SheetModal
        visible={selectedLead !== null}
        title={selectedLead?.name ?? 'Client'}
        onClose={() => setSelectedLead(null)}
      >
        {selectedLead ? (
          <View style={{ gap: 12 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={{ color: colors.label, fontSize: 19, fontWeight: '800' }}>
                {selectedLead.name}
              </Text>
              <StatusBadge status={selectedLead.status} />
            </View>

            <Text selectable style={{ color: colors.secondaryLabel, fontSize: 14 }}>
              Phone: {selectedLead.phone}
              {selectedLead.email ? `\nEmail: ${selectedLead.email}` : ''}
              {selectedLead.city ? `\nComune: ${selectedLead.city}` : ''}
              {selectedLead.address ? `\nAddress: ${selectedLead.address}` : ''}
              {`\nProject: ${selectedLead.projectInterest}`}
              {selectedLead.visitDatetime ? `\nSite Survey: ${selectedLead.visitDatetime}` : ''}
              {selectedLead.interestScore ? `\nInterest Score: ${selectedLead.interestScore}/10` : ''}
            </Text>

            {selectedLead.notes ? (
              <View
                style={{
                  backgroundColor: colors.tertiarySystemBackground,
                  padding: 10,
                  borderRadius: 10,
                }}
              >
                <Text selectable style={{ color: colors.secondaryLabel, fontSize: 12 }}>
                  {selectedLead.notes}
                </Text>
              </View>
            ) : null}

            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Pressable
                onPress={async () => {
                  const target = selectedLead;
                  setSelectedLead(null);
                  await triggerAiCall(target);
                }}
                style={[pillBtn(colors.brandEmerald), { flex: 1, justifyContent: 'center', paddingVertical: 12 }]}
              >
                <AppIcon sf="phone.fill" md="call" size={16} color="#FFFFFF" />
                <Text style={pillText}>Call with Retell AI</Text>
              </Pressable>

              <Pressable
                onPress={async () => {
                  const target = selectedLead;
                  setSelectedLead(null);
                  await sendWhatsAppFollowup(target);
                }}
                style={[pillBtn(colors.brandWhatsApp), { flex: 1, justifyContent: 'center', paddingVertical: 12 }]}
              >
                <AppIcon sf="message.fill" md="chat" size={16} color="#FFFFFF" />
                <Text style={pillText}>WhatsApp Follow-Up</Text>
              </Pressable>
            </View>

            <Text style={{ color: colors.tertiaryLabel, fontSize: 12, fontWeight: '700' }}>
              Update Status:
            </Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              {(['new', 'interested', 'visit_booked', 'callback', 'dnc'] as LeadStatus[]).map(
                (st) => (
                  <Pressable
                    key={st}
                    onPress={async () => {
                      await updateLeadStatus(selectedLead.id, st);
                      setSelectedLead({ ...selectedLead, status: st });
                    }}
                    style={{
                      paddingHorizontal: 10,
                      paddingVertical: 6,
                      borderRadius: 8,
                      backgroundColor:
                        selectedLead.status === st
                          ? colors.brandIndigo
                          : colors.tertiarySystemBackground,
                    }}
                  >
                    <Text
                      style={{
                        color: selectedLead.status === st ? '#FFFFFF' : (colors.label as string),
                        fontSize: 12,
                        fontWeight: '600',
                      }}
                    >
                      {st}
                    </Text>
                  </Pressable>
                )
              )}
            </View>
          </View>
        ) : null}
      </SheetModal>

      {/* Add Client Sheet */}
      <SheetModal
        visible={addSheetOpen}
        title="Add Client Manually"
        onClose={() => setAddSheetOpen(false)}
      >
        <TextInput
          value={newName}
          onChangeText={setNewName}
          placeholder="Full Name (e.g. Marco Bellini)"
          placeholderTextColor={colors.tertiaryLabel as string}
          style={fieldStyle}
        />
        <TextInput
          value={newPhone}
          onChangeText={setNewPhone}
          placeholder="Phone (+39 347...)"
          placeholderTextColor={colors.tertiaryLabel as string}
          keyboardType="phone-pad"
          style={fieldStyle}
        />
        <TextInput
          value={newEmail}
          onChangeText={setNewEmail}
          placeholder="Email (optional)"
          placeholderTextColor={colors.tertiaryLabel as string}
          keyboardType="email-address"
          autoCapitalize="none"
          style={fieldStyle}
        />
        <TextInput
          value={newCity}
          onChangeText={setNewCity}
          placeholder="Comune / City (e.g. Padova)"
          placeholderTextColor={colors.tertiaryLabel as string}
          style={fieldStyle}
        />
        <TextInput
          value={newProject}
          onChangeText={setNewProject}
          placeholder="Project Interest"
          placeholderTextColor={colors.tertiaryLabel as string}
          style={fieldStyle}
        />

        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Pressable
            onPress={() => setNewLang('it')}
            style={{
              flex: 1,
              paddingVertical: 10,
              borderRadius: 10,
              backgroundColor:
                newLang === 'it' ? colors.brandEmerald : colors.tertiarySystemBackground,
              alignItems: 'center',
            }}
          >
            <Text style={{ color: newLang === 'it' ? '#FFFFFF' : (colors.label as string), fontWeight: '700' }}>
              Italiano (1st)
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setNewLang('en')}
            style={{
              flex: 1,
              paddingVertical: 10,
              borderRadius: 10,
              backgroundColor:
                newLang === 'en' ? colors.brandIndigo : colors.tertiarySystemBackground,
              alignItems: 'center',
            }}
          >
            <Text style={{ color: newLang === 'en' ? '#FFFFFF' : (colors.label as string), fontWeight: '700' }}>
              English
            </Text>
          </Pressable>
        </View>

        <Pressable
          onPress={async () => {
            await addLead({
              name: newName,
              phone: newPhone,
              email: newEmail,
              city: newCity,
              projectInterest: newProject,
              preferredLanguage: newLang,
            });
            setNewName('');
            setNewPhone('');
            setNewEmail('');
            setNewCity('');
            setAddSheetOpen(false);
          }}
          style={{
            backgroundColor: colors.brandEmerald,
            paddingVertical: 13,
            borderRadius: 12,
            alignItems: 'center',
            marginTop: 4,
          }}
        >
          <Text style={{ color: '#FFFFFF', fontSize: 15, fontWeight: '700' }}>
            Save Client & Sync Excel
          </Text>
        </Pressable>
      </SheetModal>
    </View>
  );
}

function pillBtn(bg: string) {
  return {
    backgroundColor: bg,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 6,
  };
}

const pillText = {
  color: '#FFFFFF',
  fontSize: 12,
  fontWeight: '700' as const,
};

const fieldStyle = {
  backgroundColor: colors.tertiarySystemBackground,
  color: colors.label,
  borderRadius: 10,
  paddingHorizontal: 12,
  paddingVertical: 10,
  fontSize: 14,
} as const;
