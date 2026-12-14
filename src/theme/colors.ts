import { Platform } from 'react-native';
import { Color } from 'expo-router';

export const colors = {
  label: Platform.select({
    ios: Color.ios.label,
    android: Color.android.dynamic.onSurface,
    default: '#111827',
  })!,
  secondaryLabel: Platform.select({
    ios: Color.ios.secondaryLabel,
    android: Color.android.dynamic.onSurfaceVariant,
    default: '#4B5563',
  })!,
  tertiaryLabel: Platform.select({
    ios: Color.ios.tertiaryLabel,
    android: Color.android.dynamic.outline,
    default: '#6B7280',
  })!,
  separator: Platform.select({
    ios: Color.ios.separator,
    android: Color.android.dynamic.outlineVariant,
    default: '#E5E7EB',
  })!,
  systemBackground: Platform.select({
    ios: Color.ios.systemBackground,
    android: Color.android.dynamic.surface,
    default: '#F9FAFB',
  })!,
  secondarySystemBackground: Platform.select({
    ios: Color.ios.secondarySystemBackground,
    android: Color.android.dynamic.surfaceVariant,
    default: '#FFFFFF',
  })!,
  tertiarySystemBackground: Platform.select({
    ios: Color.ios.tertiarySystemBackground,
    android: Color.android.dynamic.surfaceContainerLow,
    default: '#F3F4F6',
  })!,
  systemBlue: Platform.select({
    ios: Color.ios.systemBlue,
    android: Color.android.dynamic.primary,
    default: '#007AFF',
  })!,
  // Im Cold Call Agent Brand (Blue-Violet Logo Palette) & Semantic Status Tokens
  brandPrimary: '#2563EB',
  brandViolet: '#5B21B6',
  brandPrimarySoft: 'rgba(37, 99, 235, 0.14)',
  brandEmerald: '#0B8A5F',
  brandEmeraldSoft: 'rgba(11, 138, 95, 0.14)',
  brandAmber: '#D97706',
  brandAmberSoft: 'rgba(217, 119, 6, 0.14)',
  brandIndigo: '#4F46E5',
  brandIndigoSoft: 'rgba(79, 70, 229, 0.14)',
  brandRed: '#DC2626',
  brandRedSoft: 'rgba(220, 38, 38, 0.14)',
  brandWhatsApp: '#16A34A',
  brandWhatsAppSoft: 'rgba(22, 163, 74, 0.14)',
};
