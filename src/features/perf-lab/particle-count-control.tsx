import { Pressable, StyleSheet, View } from 'react-native';

import { useTheme } from '@/core/theme/theme-provider';
import { ThemedText } from '@/shared/ui/themed-text';

import { ANIMATION_LAB } from './config';

interface ParticleCountControlProps {
  count: number;
  onChange: (count: number) => void;
  label?: string;
}

/** Row of preset buttons that set the live particle count. */
export function ParticleCountControl({ count, onChange, label = 'Số hạt' }: ParticleCountControlProps) {
  const { colors } = useTheme();

  return (
    <View style={styles.wrap}>
      <ThemedText variant="caption" secondary style={styles.label}>
        {label}
      </ThemedText>
      <View style={styles.presets}>
        {ANIMATION_LAB.presets.map((preset) => {
          const active = preset === count;
          return (
            <Pressable
              key={preset}
              testID={`particle-preset-${preset}`}
              onPress={() => onChange(preset)}
              style={[
                styles.preset,
                {
                  borderColor: active ? colors.accent : colors.border,
                  backgroundColor: active ? colors.accent : 'transparent',
                },
              ]}
            >
              <ThemedText variant="caption" style={{ color: active ? '#ffffff' : colors.textSecondary }}>
                {preset}
              </ThemedText>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: 6,
  },
  label: {
    fontSize: 11,
  },
  presets: {
    flexDirection: 'row',
    gap: 8,
  },
  preset: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 8,
  },
});
