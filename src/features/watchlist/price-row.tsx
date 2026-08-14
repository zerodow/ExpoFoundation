import { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { useQuote } from '@/core/realtime';
import { useTheme } from '@/core/theme/theme-provider';
import { ThemedText } from '@/shared/ui/themed-text';
import { formatChangePercent, formatPrice, formatVolume } from '@/shared/utils/format';

import { colorForChangePct } from './market-colors';
import { usePriceFlash } from './price-flash';

interface PriceRowProps {
  ticker: string;
}

/**
 * One board row. Memoized and subscribed to exactly one ticker — a tick for
 * any other symbol must never re-render this component.
 */
export const PriceRow = memo(function PriceRow({ ticker }: PriceRowProps) {
  const quote = useQuote(ticker);
  const { colors, spacing } = useTheme();

  const changeColor = colorForChangePct(quote?.changePct ?? 0);
  const flashStyle = usePriceFlash(quote?.last, changeColor);

  return (
    <View
      testID={`price-row-${ticker}`}
      style={[styles.row, { borderBottomColor: colors.border, paddingHorizontal: spacing.md }]}
    >
      <ThemedText variant="body" style={styles.ticker}>
        {ticker}
      </ThemedText>

      <Animated.View style={[styles.priceCell, flashStyle]}>
        <ThemedText
          testID={`price-last-${ticker}`}
          variant="body"
          style={{ color: changeColor, fontVariant: ['tabular-nums'] }}
        >
          {quote ? formatPrice(quote.last) : '—'}
        </ThemedText>
      </Animated.View>

      <ThemedText
        testID={`price-change-${ticker}`}
        variant="caption"
        style={[styles.changeCell, { color: changeColor, fontVariant: ['tabular-nums'] }]}
      >
        {quote ? formatChangePercent(quote.changePct) : '—'}
      </ThemedText>

      <ThemedText
        testID={`price-vol-${ticker}`}
        variant="caption"
        secondary
        style={styles.volumeCell}
      >
        {quote ? formatVolume(quote.totalVol) : '—'}
      </ThemedText>
    </View>
  );
});

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 44,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  ticker: { flex: 1.2, fontWeight: '600' },
  priceCell: { flex: 1, alignItems: 'flex-end', borderRadius: 4, paddingVertical: 2 },
  changeCell: { flex: 1, textAlign: 'right' },
  volumeCell: { flex: 1, textAlign: 'right' },
});
