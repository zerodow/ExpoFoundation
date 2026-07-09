import '@/core/i18n';

import { QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { createQueryClient } from '@/core/api/query-client';
import { RealtimeProvider } from '@/core/realtime';
import { createAppTickSource } from '@/core/realtime/create-app-tick-source';
import { ThemeProvider } from '@/core/theme/theme-provider';
import { UnlockScreen } from '@/features/auth/unlock-screen';
import { useSessionStore } from '@/features/auth/session-store';
import { useSessionLifecycle } from '@/features/auth/use-session-lifecycle';

function SessionGatedStack() {
  useSessionLifecycle();
  const status = useSessionStore((s) => s.status);

  // Locked sessions see only the unlock screen — content stays hidden.
  if (status === 'locked') {
    return <UnlockScreen />;
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="login" />
    </Stack>
  );
}

export default function RootLayout() {
  const [createSource] = useState(() => createAppTickSource());
  const [queryClient] = useState(() => createQueryClient());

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
