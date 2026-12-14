import {
  Tabs,
  TabList,
  TabTrigger,
  TabSlot,
  type TabTriggerSlotProps,
  type TabListProps,
} from 'expo-router/ui';
import type { ComponentProps } from 'react';
import { Pressable, Text, View, StyleSheet } from 'react-native';

import { BrandLogo } from '@/components/brand-logo';
import { colors } from '@/theme/colors';

export default function AppTabs() {
  return (
    <Tabs style={{ flex: 1, height: '100%' }}>
      <TabList asChild>
        <CustomTabList>
          <TabTrigger name="index" href="/" asChild>
            <TabButton>Overview</TabButton>
          </TabTrigger>
          <TabTrigger name="leads" href="/leads" asChild>
            <TabButton>Clients</TabButton>
          </TabTrigger>
          <TabTrigger name="calls" href="/calls" asChild>
            <TabButton>Calls & Chat</TabButton>
          </TabTrigger>
          <TabTrigger name="excel" href="/excel" asChild>
            <TabButton>Excel & Cloud</TabButton>
          </TabTrigger>
          <TabTrigger name="profile" href="/profile" asChild>
            <TabButton>Profile & AI</TabButton>
          </TabTrigger>
        </CustomTabList>
      </TabList>
      <TabSlot style={{ flex: 1, height: '100%' }} />
    </Tabs>
  );
}

type TabButtonProps = Omit<TabTriggerSlotProps, 'ref'> &
  Pick<ComponentProps<typeof Pressable>, 'ref'>;

function TabButton({ children, isFocused, ...props }: TabButtonProps) {
  return (
    <Pressable {...props} style={({ pressed }) => pressed && styles.pressed}>
      <View
        style={[
          styles.tabButtonView,
          {
            backgroundColor: isFocused ? colors.brandPrimary : 'transparent',
          },
        ]}
      >
        <Text
          style={{
            color: isFocused ? '#FFFFFF' : (colors.secondaryLabel as string),
            fontSize: 13,
            fontWeight: '700',
          }}
        >
          {children}
        </Text>
      </View>
    </Pressable>
  );
}

function CustomTabList(props: TabListProps) {
  return (
    <View style={styles.tabListContainer}>
      <View
        style={[
          styles.innerContainer,
          {
            backgroundColor: colors.secondarySystemBackground as string,
            boxShadow: '0 4px 16px rgba(0, 0, 0, 0.08)',
          },
        ]}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <BrandLogo size={28} />
          <Text style={[styles.brandText, { color: colors.brandPrimary }]}>
            Im Cold Call Agent
          </Text>
        </View>
        <View style={styles.linksRow}>{props.children}</View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  tabListContainer: {
    width: '100%',
    paddingHorizontal: 12,
    paddingTop: 10,
    paddingBottom: 6,
    alignItems: 'center',
    zIndex: 20,
  },
  innerContainer: {
    width: '100%',
    maxWidth: 960,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 10,
  },
  brandText: {
    fontSize: 15,
    fontWeight: '800',
  },
  linksRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  pressed: {
    opacity: 0.75,
  },
  tabButtonView: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 10,
  },
});
