import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/core/theme/theme-provider';
import { ThemedText } from '@/shared/ui/themed-text';

export interface PerfHudLine {
  label: string;
  value: string;
}

/** Floating, non-interactive metrics overlay pinned to the top-right corner. */
export function PerfHud({ lines }: { lines: PerfHudLine[] }) {
  const { colors } = useTheme();

  return (
    <View
      testID="perf-hud"
      pointerEvents="none"
      style={[styles.hud, { backgroundColor: colors.surface, borderColor: colors.border }]}
    >
      {lines.map((line) => (
        <View key={line.label} style={styles.row}>
          <ThemedText variant="caption" secondary style={styles.label}>
            {line.label}
          </ThemedText>
          <ThemedText variant="caption" style={styles.value}>
            {line.value}
          </ThemedText>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  hud: {
    position: 'absolute',
    top: 8,
    right: 12,
    minWidth: 96,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 8,
    gap: 2,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
  },
  label: {
    fontSize: 10,
  },
  value: {
    fontSize: 10,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
});
