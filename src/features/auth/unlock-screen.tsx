import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { authenticateBiometric } from '@/core/security/session-gate';
import { useTheme } from '@/core/theme/theme-provider';
import { Screen } from '@/shared/ui/screen';
import { ThemedText } from '@/shared/ui/themed-text';

import { useSessionStore } from './session-store';
import { useSignOut } from './use-sign-out';

/** Full-screen lock shown when a session must re-authenticate. */
export function UnlockScreen() {
  const { t } = useTranslation();
  const { colors, spacing } = useTheme();
  const unlock = useSessionStore((s) => s.unlock);
  const signOut = useSignOut();

  const onUnlock = useCallback(async () => {
    const result = await authenticateBiometric(t('auth.unlockPrompt'));
    if (result.ok) unlock();
  }, [unlock, t]);

  return (
    <Screen testID="screen-unlock">
      <View style={styles.container}>
        <ThemedText variant="heading" style={{ marginBottom: spacing.xl }}>
          {t('auth.locked')}
        </ThemedText>
        <Pressable
          testID="unlock-button"
          accessibilityRole="button"
          onPress={onUnlock}
          style={[styles.button, { backgroundColor: colors.accent }]}
        >
          <ThemedText style={styles.buttonLabel}>{t('auth.unlock')}</ThemedText>
        </Pressable>
        <Pressable
          testID="unlock-signout"
          accessibilityRole="button"
          onPress={() => void signOut()}
        >
          <ThemedText variant="caption" secondary style={{ marginTop: spacing.lg }}>
            {t('auth.signOut')}
          </ThemedText>
        </Pressable>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  button: {
    height: 48,
    minWidth: 200,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonLabel: { color: '#ffffff', fontWeight: '600' },
});
