import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { useConnectionState } from '@/core/realtime';
import { useTheme } from '@/core/theme/theme-provider';
import { ThemedText } from '@/shared/ui/themed-text';

/** Thin status strip; hidden while the feed is healthy. */
export function ConnectionBanner() {
  const state = useConnectionState();
  const { colors, spacing } = useTheme();
  const { t } = useTranslation();

  if (state === 'open') return null;

  return (
    <View
      testID="connection-banner"
      style={{ backgroundColor: colors.danger, paddingVertical: spacing.xs, alignItems: 'center' }}
    >
      <ThemedText variant="caption" style={{ color: '#ffffff' }}>
        {t(`connection.${state}`)}
      </ThemedText>
    </View>
  );
}
