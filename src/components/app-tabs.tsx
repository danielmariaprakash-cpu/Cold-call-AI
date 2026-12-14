import { NativeTabs } from 'expo-router/native-tabs';
import { useColorScheme } from 'react-native';

import { colors } from '@/theme/colors';

export default function AppTabs() {
  useColorScheme();

  return (
    <NativeTabs
      backgroundColor={colors.systemBackground as string}
      indicatorColor={colors.brandPrimarySoft}
      labelStyle={{ selected: { color: colors.brandPrimary } }}
    >
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Label>Overview</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="house.fill" md="home" />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="leads">
        <NativeTabs.Trigger.Label>Clients</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="person.2.fill" md="people" />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="calls">
        <NativeTabs.Trigger.Label>Calls & Chat</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="message.and.waveform.fill" md="forum" />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="excel">
        <NativeTabs.Trigger.Label>Excel & Cloud</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="tablecells.fill" md="table_chart" />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="profile">
        <NativeTabs.Trigger.Label>Profile & AI</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="person.crop.circle.fill" md="settings" />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
