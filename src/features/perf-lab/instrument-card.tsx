import { Ionicons } from '@expo/vector-icons';
import { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { useTheme } from '@/core/theme/theme-provider';
import { colorForChangePct } from '@/features/watchlist/market-colors';
import { usePriceFlash } from '@/features/watchlist/price-flash';
import { ThemedText } from '@/shared/ui/themed-text';
import { formatChangePercent, formatPrice, formatQuantity, formatVolume } from '@/shared/utils/format';

import type { Instrument } from './instrument-dataset';
import { Sparkline } from './sparkline';
import { useLiveQuote } from './use-live-quote';

const TABULAR = { fontVariant: ['tabular-nums' as const] };

/**
 * A deliberately heavy grid tile: avatar + identity header, an SVG sparkline,
 * a quote row, a stats row, and a day-range bar. Subscribes to its own live
 * quote — when a tick engine is streaming, only this row re-renders and its
 * price cell flashes; otherwise it shows static data. Memoised so FlashList
 * recycling only re-renders when its instrument changes.
 */
export const InstrumentCard = memo(function InstrumentCard({ item }: { item: Instrument }) {
  const { colors } = useTheme();
  const live = useLiveQuote(item.id);
  const last = live?.last ?? item.last;
  const changePct = live?.changePct ?? item.changePct;

  const changeColor = colorForChangePct(changePct);
  const up = changePct >= 0;
  const range = item.dayHigh - item.dayLow;
  const pos = range > 0 ? Math.max(0, Math.min(1, (last - item.dayLow) / range)) : 0.5;
  const flashStyle = usePriceFlash(live?.last, changeColor);

  return (
    <View
      testID={`instrument-card-${item.id}`}
      style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}
    >
      <View style={styles.header}>
        <View style={[styles.avatar, { backgroundColor: item.avatarColor }]}>
          <ThemedText style={styles.avatarText}>{item.symbol}</ThemedText>
        </View>
        <View style={styles.identity}>
          <ThemedText variant="body" style={styles.symbol} numberOfLines={1}>
            {item.symbol}
          </ThemedText>
          <ThemedText variant="caption" secondary numberOfLines={1}>
            {item.name}
          </ThemedText>
        </View>
        <View style={[styles.badge, { borderColor: colors.border }]}>
          <ThemedText variant="caption" secondary style={styles.badgeText}>
            {item.exchange}
          </ThemedText>
        </View>
      </View>

      <Sparkline points={item.spark} color={changeColor} />

      <View style={styles.quoteRow}>
        <Animated.View style={[styles.priceWrap, flashStyle]}>
          <ThemedText variant="title" style={[TABULAR, { color: changeColor }]}>
            {formatPrice(last)}
          </ThemedText>
        </Animated.View>
        <View style={styles.changeRow}>
          <Ionicons name={up ? 'caret-up' : 'caret-down'} size={12} color={changeColor} />
          <ThemedText variant="caption" style={[TABULAR, { color: changeColor }]}>
            {formatChangePercent(changePct)}
          </ThemedText>
        </View>
      </View>

      <View style={styles.statsRow}>
        <ThemedText variant="caption" secondary style={TABULAR}>
          {`KL ${formatVolume(item.volume)}`}
        </ThemedText>
        <ThemedText variant="caption" secondary style={TABULAR}>
          {`${formatQuantity(item.marketCapB)} tỷ`}
        </ThemedText>
      </View>

      <View style={[styles.rangeTrack, { backgroundColor: colors.surfaceAlt }]}>
        <View style={[styles.rangeFill, { width: `${pos * 100}%`, backgroundColor: changeColor }]} />
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  card: {
    flex: 1,
    margin: 6,
    padding: 10,
    gap: 8,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 10,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: '700',
  },
  identity: {
    flex: 1,
  },
  symbol: {
    fontWeight: '700',
  },
  badge: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 4,
    paddingHorizontal: 4,
    paddingVertical: 1,
  },
  badgeText: {
    fontSize: 10,
  },
  quoteRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  priceWrap: {
    borderRadius: 4,
    paddingHorizontal: 4,
    paddingVertical: 1,
  },
  changeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  rangeTrack: {
    height: 4,
    borderRadius: 2,
    overflow: 'hidden',
  },
  rangeFill: {
    height: 4,
    borderRadius: 2,
  },
});
