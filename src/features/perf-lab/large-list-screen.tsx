import { FlashList } from '@shopify/flash-list';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { useTheme } from '@/core/theme/theme-provider';
import { Screen } from '@/shared/ui/screen';
import { ThemedText } from '@/shared/ui/themed-text';

import type { Instrument } from './instrument-dataset';
import { InstrumentCard } from './instrument-card';
import { applyLiveTicks, getLiveQuote, resetLiveQuotes, type LiveQuote } from './live-price-store';
import { PerfHud } from './perf-hud';
import { nextPrice } from './price-walk';
import { useInstrumentPaging } from './use-instrument-paging';
import { useJsFps } from './use-js-fps';
import { useScreenFocus } from './use-screen-focus';
import { useTickEngine } from './use-tick-engine';

/** Realtime intensity presets: rows re-priced per tick and the tick interval. */
const LIVE_MODES = [
  { label: 'Tắt', updatesPerTick: 0, intervalMs: 0 },
  { label: 'Chậm', updatesPerTick: 10, intervalMs: 500 },
  { label: 'Vừa', updatesPerTick: 40, intervalMs: 300 },
  { label: 'Nhanh', updatesPerTick: 120, intervalMs: 150 },
] as const;

type LiveStrategy = 'per-row' | 'whole-array';

const STRATEGIES: { key: LiveStrategy; label: string }[] = [
  { key: 'per-row', label: 'Per-row store' },
  { key: 'whole-array', label: 'Cả mảng' },
];

/**
 * Large-list experiment with two realtime strategies to compare:
 * - per-row store: only the rows that tick re-render (and flash).
 * - whole-array: the list state is rebuilt every tick — the anti-pattern that
 *   re-renders everything and scales with the whole dataset. The HUD JS FPS
 *   shows the gap.
 */
export function LargeListScreen() {
  const { colors, spacing } = useTheme();
  const jsFps = useJsFps();
  const focused = useScreenFocus();
  const { data, loadMore, applyWholeArrayTick } = useInstrumentPaging();
  const [modeIndex, setModeIndex] = useState(0);
  const [strategy, setStrategy] = useState<LiveStrategy>('per-row');
  const mode = LIVE_MODES[modeIndex] ?? LIVE_MODES[0];
  const streaming = focused && mode.updatesPerTick > 0;

  // Per-row strategy: push updates for random ids into the live store.
  const perRowTick = useCallback(() => {
    if (data.length === 0) return;
    const updates: { id: string; quote: LiveQuote }[] = [];
    for (let i = 0; i < mode.updatesPerTick; i += 1) {
      const item = data[Math.floor(Math.random() * data.length)];
      if (!item) continue;
      const reference = item.last;
      const last = nextPrice(reference, getLiveQuote(item.id)?.last ?? reference);
      const changePct = Math.round(((last - reference) / reference) * 10000) / 100;
      updates.push({ id: item.id, quote: { last, changePct } });
    }
    applyLiveTicks(updates);
  }, [data, mode.updatesPerTick]);

  useTickEngine(perRowTick, streaming && strategy === 'per-row', mode.intervalMs);
  useTickEngine(applyWholeArrayTick, streaming && strategy === 'whole-array', mode.intervalMs);

  // Live store only applies to per-row; clear it otherwise so rows show their
  // (array-driven or static) data. Also clear when leaving/blurring the screen.
  useEffect(() => {
    if (strategy !== 'per-row' || !focused) resetLiveQuotes();
  }, [strategy, focused]);
  useEffect(() => () => resetLiveQuotes(), []);

  const renderItem = useCallback(
    ({ item }: { item: Instrument }) => <InstrumentCard item={item} />,
    [],
  );
  const keyExtractor = useCallback((item: Instrument) => item.id, []);

  return (
    <Screen padded={false} testID="screen-perf-list">
      <View style={[styles.header, { paddingHorizontal: spacing.lg, borderBottomColor: colors.border }]}>
        <ThemedText variant="title">Danh sách lớn</ThemedText>

        <View style={styles.row}>
          {STRATEGIES.map(({ key, label }) => {
            const active = key === strategy;
            return (
              <Pressable
                key={key}
                testID={`live-strategy-${key}`}
                onPress={() => setStrategy(key)}
                style={[
                  styles.pill,
                  {
                    borderColor: active ? colors.accent : colors.border,
                    backgroundColor: active ? colors.accent : 'transparent',
                  },
                ]}
              >
                <ThemedText variant="caption" style={{ color: active ? '#ffffff' : colors.textSecondary }}>
                  {label}
                </ThemedText>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.row}>
          {LIVE_MODES.map((option, index) => {
            const active = index === modeIndex;
            return (
              <Pressable
                key={option.label}
                testID={`live-mode-${option.label}`}
                onPress={() => setModeIndex(index)}
                style={[
                  styles.pill,
                  {
                    borderColor: active ? colors.accent : colors.border,
                    backgroundColor: active ? colors.accent : 'transparent',
                  },
                ]}
              >
                <ThemedText variant="caption" style={{ color: active ? '#ffffff' : colors.textSecondary }}>
                  {option.label}
                </ThemedText>
              </Pressable>
            );
          })}
        </View>
      </View>

      <FlashList
        testID="perf-large-list"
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
          { label: 'JS', value: `${jsFps} fps` },
          { label: 'Mode', value: strategy === 'per-row' ? 'Per-row' : 'Cả mảng' },
          { label: 'Live', value: mode.label },
          { label: 'Rows', value: `${data.length}` },
        ]}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingTop: 8,
    paddingBottom: 8,
    gap: 6,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  row: {
    flexDirection: 'row',
    gap: 8,
  },
  pill: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 6,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 8,
  },
});
