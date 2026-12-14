import { Text, View } from 'react-native';

import { colors } from '@/theme/colors';

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  accentColor?: string;
}

export function StatCard({
  title,
  value,
  subtitle,
  accentColor = colors.brandEmerald,
}: StatCardProps) {
  return (
    <View
      style={{
        flex: 1,
        minWidth: 145,
        backgroundColor: colors.secondarySystemBackground,
        borderRadius: 16,
        borderCurve: 'continuous',
        padding: 14,
        gap: 4,
        boxShadow: '0 1px 4px rgba(0, 0, 0, 0.06)',
      }}
    >
      <Text
        style={{
          color: colors.secondaryLabel,
          fontSize: 12,
          fontWeight: '600',
        }}
        numberOfLines={1}
      >
        {title}
      </Text>
      <Text
        selectable
        style={{
          color: accentColor,
          fontSize: 26,
          fontWeight: '800',
          fontVariant: ['tabular-nums'],
        }}
      >
        {value}
      </Text>
      {subtitle ? (
        <Text
          style={{ color: colors.tertiaryLabel, fontSize: 11 }}
          numberOfLines={1}
        >
          {subtitle}
        </Text>
      ) : null}
    </View>
  );
}
