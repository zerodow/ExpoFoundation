import { FlashList } from '@shopify/flash-list';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { useTheme } from '@/core/theme/theme-provider';
import { Screen } from '@/shared/ui/screen';
import { ThemedText } from '@/shared/ui/themed-text';

import type { Instrument } from './instrument-dataset';
import { InstrumentCard } from './instrument-card';
import { ParticleCountControl } from './particle-count-control';
import { ParticleField } from './particle-field';
import { PerfHud } from './perf-hud';
import { useAnimationClock } from './use-animation-clock';
import { useInstrumentPaging } from './use-instrument-paging';
import { useJsFps } from './use-js-fps';
import { useScreenFocus } from './use-screen-focus';

/** Height of the animation band pinned above the list. */
const BAND_HEIGHT = 190;
/** Particles running in the band by default — a heavy top animation. */
const DEFAULT_PARTICLES = 160;

/**
 * Combined-load experiment: a complex particle animation pinned at the top
 * (UI thread) over a paged list of complex rows (JS thread). Pushed over the
 * tabs, so the animation tab's particles keep running underneath — this screen
 * shows both threads under simultaneous pressure while scrolling.
 */
export function CombinedStressScreen() {
  const { colors, spacing } = useTheme();
  const jsFps = useJsFps();
  const focused = useScreenFocus();
  const { clock, uiFps } = useAnimationClock(focused);
  const { data, loadMore } = useInstrumentPaging();
  const [count, setCount] = useState<number>(DEFAULT_PARTICLES);

  const renderItem = useCallback(
    ({ item }: { item: Instrument }) => <InstrumentCard item={item} />,
    [],
  );
  const keyExtractor = useCallback((item: Instrument) => item.id, []);

  return (
    <Screen padded={false} testID="screen-perf-combo">
      <View style={[styles.topBar, { paddingHorizontal: spacing.md, borderBottomColor: colors.border }]}>
        <Pressable testID="combo-back" onPress={() => router.back()} hitSlop={10} style={styles.back}>
          <Ionicons name="chevron-back" size={24} color={colors.accent} />
        </Pressable>
        <ThemedText variant="title">List + Animation</ThemedText>
      </View>

      <View style={[styles.band, { height: BAND_HEIGHT, borderBottomColor: colors.border }]}>
        <ParticleField count={count} clock={clock} style={StyleSheet.absoluteFill} />
        <View style={[styles.control, { paddingHorizontal: spacing.md }]}>
          <ParticleCountControl count={count} onChange={setCount} />
        </View>
      </View>

      <FlashList
        testID="perf-combo-list"
        data={data}
        renderItem={renderItem}
        keyExtractor={keyExtractor}
        numColumns={2}
        onEndReached={loadMore}
        onEndReachedThreshold={0.6}
        drawDistance={800}
      />

      <PerfHud
        lines={[
          { label: 'UI', value: `${uiFps} fps` },
          { label: 'JS', value: `${jsFps} fps` },
          { label: 'Hạt', value: `${count}` },
          { label: 'Rows', value: `${data.length}` },
        ]}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingTop: 8,
    paddingBottom: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  back: {
    marginLeft: -4,
  },
  band: {
    justifyContent: 'flex-end',
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  control: {
    paddingBottom: 10,
  },
});
