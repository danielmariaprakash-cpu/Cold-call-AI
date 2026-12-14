import { useEffect } from 'react';
import { DarkTheme, DefaultTheme, ErrorBoundary, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useColorScheme } from 'react-native';

import AppTabs from '@/components/app-tabs';
import { CrmProvider } from '@/hooks/use-crm-store';

export { ErrorBoundary };

SplashScreen.preventAutoHideAsync().catch(() => {});

function AppShell() {
  const colorScheme = useColorScheme();

  useEffect(() => {
    SplashScreen.hideAsync().catch(() => {});
  }, []);

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <AppTabs />
    </ThemeProvider>
  );
}

export default function RootLayout() {
  return (
    <CrmProvider>
      <AppShell />
    </CrmProvider>
  );
}
