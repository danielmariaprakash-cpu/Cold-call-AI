import { Text, View } from 'react-native';

import { colors } from '@/theme/colors';
import type { LeadStatus } from '@/types/crm';

const STATUS_META: Record<
  LeadStatus,
  { label: string; bg: string; fg: string }
> = {
  new: { label: 'New', bg: colors.brandIndigoSoft, fg: colors.brandIndigo },
  calling: { label: 'Calling', bg: colors.brandAmberSoft, fg: colors.brandAmber },
  no_answer: { label: 'No Answer', bg: colors.brandAmberSoft, fg: colors.brandAmber },
  interested: { label: 'Said YES', bg: colors.brandEmeraldSoft, fg: colors.brandEmerald },
  visit_booked: { label: 'Survey Booked', bg: colors.brandWhatsAppSoft, fg: colors.brandWhatsApp },
  visit_confirmed: { label: 'Confirmed', bg: colors.brandWhatsAppSoft, fg: colors.brandWhatsApp },
  callback: { label: 'Callback', bg: colors.brandIndigoSoft, fg: colors.brandIndigo },
  not_interested: { label: 'Not Interested', bg: 'rgba(107,114,128,0.14)', fg: '#6B7280' },
  dnc: { label: 'DNC', bg: colors.brandRedSoft, fg: colors.brandRed },
};

export function StatusBadge({ status }: { status: LeadStatus }) {
  const meta = STATUS_META[status] ?? STATUS_META.new;
  return (
    <View
      style={{
        backgroundColor: meta.bg,
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: 999,
        alignSelf: 'flex-start',
      }}
    >
      <Text style={{ color: meta.fg, fontSize: 11, fontWeight: '700' }}>
        {meta.label}
      </Text>
    </View>
  );
}

export function LanguageBadge({ lang }: { lang: 'it' | 'en' }) {
  const isIt = lang === 'it';
  return (
    <View
      style={{
        backgroundColor: isIt ? colors.brandEmeraldSoft : colors.brandIndigoSoft,
        paddingHorizontal: 7,
        paddingVertical: 2,
        borderRadius: 6,
        borderCurve: 'continuous',
      }}
    >
      <Text
        style={{
          color: isIt ? colors.brandEmerald : colors.brandIndigo,
          fontSize: 11,
          fontWeight: '700',
        }}
      >
        {isIt ? 'IT 1st' : 'EN'}
      </Text>
    </View>
  );
}
