import { Redirect, Tabs } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { useSessionStore } from '@/features/auth/session-store';
import { AnimatedTabBar } from '@/shared/ui/tab-bar/animated-tab-bar';

export default function TabsLayout() {
  const { t } = useTranslation();
  const status = useSessionStore((s) => s.status);

  // Unauthenticated users never see the trading shell.
  if (status === 'unauthenticated') {
    return <Redirect href="/login" />;
  }

  return (
    <Tabs
      tabBar={(props) => <AnimatedTabBar {...props} />}
      screenOptions={{ headerShown: false }}
    >
      <Tabs.Screen name="index" options={{ title: t('tabs.watchlist') }} />
      <Tabs.Screen name="portfolio" options={{ title: t('tabs.portfolio') }} />
      <Tabs.Screen name="trade" options={{ title: t('tabs.trade') }} />
      <Tabs.Screen name="orders" options={{ title: t('tabs.orders') }} />
      <Tabs.Screen name="settings" options={{ title: t('tabs.settings') }} />
    </Tabs>
  );
}
