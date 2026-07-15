import '@/core/i18n';

import { QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { bootstrapSecurity } from '@/core/security/security-bootstrap';
import { useSessionInvalidationHandler } from '@/features/auth/use-sign-out';
import { useOrderUpdatesRouting } from '@/features/order/use-order-updates-routing';

import { createQueryClient } from '@/core/api/query-client';
import { RealtimeProvider } from '@/core/realtime';
import { createAppTickSource } from '@/core/realtime/create-app-tick-source';
import { ThemeProvider } from '@/core/theme/theme-provider';
import { UnlockScreen } from '@/features/auth/unlock-screen';
import { useSessionStore } from '@/features/auth/session-store';
import { useSessionLifecycle } from '@/features/auth/use-session-lifecycle';

function SessionGatedStack() {
  useSessionLifecycle();
  // App-lifetime wiring: refresh-failure teardown + order lifecycle routing.
  useSessionInvalidationHandler();
  useOrderUpdatesRouting();
  const status = useSessionStore((s) => s.status);

  // Locked sessions see only the unlock screen — content stays hidden.
  if (status === 'locked') {
    return <UnlockScreen />;
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="login" />
      <Stack.Screen name="perf-combo" />
      <Stack.Screen name="perf-contention" />
    </Stack>
  );
}

export default function RootLayout() {
  const [createSource] = useState(() => createAppTickSource());
  const [queryClient] = useState(() => createQueryClient());

  useEffect(() => {
    bootstrapSecurity().catch((error) => {
      // Pinning/RASP failures in production builds must be visible, loudly.
      console.error('[security] bootstrap failed:', error);
    });
  }, []);

  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <QueryClientProvider client={queryClient}>
          <RealtimeProvider createSource={createSource}>
            <StatusBar style="auto" />
            <SessionGatedStack />
          </RealtimeProvider>
        </QueryClientProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
