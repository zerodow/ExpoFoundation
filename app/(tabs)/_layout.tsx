import { Redirect, Tabs } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { useTheme } from '@/core/theme/theme-provider';
import { useSessionStore } from '@/features/auth/session-store';

export default function TabsLayout() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const status = useSessionStore((s) => s.status);

  // Unauthenticated users never see the trading shell.
  if (status === 'unauthenticated') {
    return <Redirect href="/login" />;
  }

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.textSecondary,
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border },
      }}
    >
      <Tabs.Screen name="index" options={{ title: t('tabs.watchlist') }} />
      <Tabs.Screen name="portfolio" options={{ title: t('tabs.portfolio') }} />
      <Tabs.Screen name="orders" options={{ title: t('tabs.orders') }} />
      <Tabs.Screen name="settings" options={{ title: t('tabs.settings') }} />
    </Tabs>
  );
}
