import { Ionicons } from '@expo/vector-icons';
import { FlashList } from '@shopify/flash-list';
import { router } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { useTheme } from '@/core/theme/theme-provider';
import { Screen } from '@/shared/ui/screen';
import { ThemedText } from '@/shared/ui/themed-text';

import { generatePage, type Instrument } from './instrument-dataset';
import { InstrumentCard } from './instrument-card';
import { PerfHud } from './perf-hud';
import { JsSpinner, UiSpinner } from './thread-spinners';
import { useAnimationClock } from './use-animation-clock';
import { useInstrumentPaging } from './use-instrument-paging';
import { useJsFps } from './use-js-fps';
import { useScreenFocus } from './use-screen-focus';

/** Rows a single simulated API burst deserialises and commits to the list. */
const BURST_ROWS = 4000;

/**
 * Contention experiment: a modest UI-thread animation and a JS-thread animation
 * run side by side over a list. Tapping "API burst" builds and (de)serialises a
 * large payload synchronously on the JS thread, then commits it to the list —
 * the realistic collision of load + render + animation. The UI spinner keeps
 * turning through the burst; the JS spinner and JS FPS visibly stall.
 */
export function ContentionScreen() {
  const { colors, spacing } = useTheme();
  const jsFps = useJsFps();
  const focused = useScreenFocus();
  const { clock, uiFps } = useAnimationClock(focused);
  const { data, loadMore, appendRows } = useInstrumentPaging();
  const [burstMs, setBurstMs] = useState(0);

  const runBurst = useCallback(() => {
    const start = Date.now();
    // Simulate a large API response landing: build then round-trip through JSON
    // (deserialise cost) synchronously on the JS thread before committing.
    const page = generatePage(data.length, BURST_ROWS, data.length + BURST_ROWS);
    const payload = JSON.parse(JSON.stringify(page)) as Instrument[];
    setBurstMs(Date.now() - start);
    appendRows(payload);
  }, [data.length, appendRows]);

  const renderItem = useCallback(
    ({ item }: { item: Instrument }) => <InstrumentCard item={item} />,
    [],
  );
  const keyExtractor = useCallback((item: Instrument) => item.id, []);

  return (
    <Screen padded={false} testID="screen-perf-contention">
      <View style={[styles.topBar, { paddingHorizontal: spacing.md, borderBottomColor: colors.border }]}>
        <Pressable testID="contention-back" onPress={() => router.back()} hitSlop={10} style={styles.back}>
          <Ionicons name="chevron-back" size={24} color={colors.accent} />
        </Pressable>
        <ThemedText variant="title">API + render + animation</ThemedText>
      </View>

      <View style={[styles.stage, { paddingHorizontal: spacing.md, borderBottomColor: colors.border }]}>
        <View style={styles.spinners}>
          <UiSpinner clock={clock} />
          <JsSpinner />
        </View>
        <Pressable
          testID="run-burst"
          onPress={runBurst}
          style={[styles.burstButton, { backgroundColor: colors.accent }]}
        >
          <Ionicons name="cloud-download-outline" size={16} color="#ffffff" />
          <ThemedText variant="caption" style={styles.burstText}>
            {`Giả lập API burst (+${BURST_ROWS} dòng)`}
          </ThemedText>
        </Pressable>
        <ThemedText variant="caption" secondary style={styles.hint}>
          Bấm khi 2 spinner đang quay: spinner UI vẫn quay, spinner JS khựng.
        </ThemedText>
      </View>

      <FlashList
        testID="perf-contention-list"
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
          { label: 'Burst', value: `${burstMs} ms` },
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
  stage: {
    paddingVertical: 12,
    gap: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  spinners: {
    flexDirection: 'row',
  },
  burstButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 8,
  },
  burstText: {
    color: '#ffffff',
    fontWeight: '700',
  },
  hint: {
    textAlign: 'center',
  },
});
