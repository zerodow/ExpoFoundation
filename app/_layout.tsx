import '@/core/i18n';

import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { RealtimeProvider } from '@/core/realtime';
import { createAppTickSource } from '@/core/realtime/create-app-tick-source';
import { ThemeProvider } from '@/core/theme/theme-provider';

export default function RootLayout() {
  const [createSource] = useState(() => createAppTickSource());

  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <RealtimeProvider createSource={createSource}>
          <StatusBar style="auto" />
          <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="(tabs)" />
          </Stack>
        </RealtimeProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
