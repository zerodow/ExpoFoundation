import { FlashList, type ViewToken } from '@shopify/flash-list';
import { useCallback, useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { useRealtime } from '@/core/realtime';
import { useTheme } from '@/core/theme/theme-provider';
import { Screen } from '@/shared/ui/screen';
import { ThemedText } from '@/shared/ui/themed-text';

import { ConnectionBanner } from './connection-banner';
import { diffViewport } from './viewport-diff';
import { PriceRow } from './price-row';
import { useWatchlistStore } from './watchlist-store';

const VIEWPORT_DEBOUNCE_MS = 150;

/**
 * Real-time price board — the performance proof of the architecture.
 * Subscriptions follow the viewport: only visible symbols stream.
 */
export function PriceBoardScreen() {
  const tickers = useWatchlistStore((s) => s.tickers);
  const { subscriptions } = useRealtime();
  const { colors, spacing } = useTheme();
  const { t } = useTranslation();

  const visibleRef = useRef(new Set<string>());
  const debounceRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const applyViewport = useCallback(
    (visible: string[]) => {
      const { entered, exited } = diffViewport(visibleRef.current, visible);
      if (entered.length > 0) subscriptions.subscribe(entered);
      if (exited.length > 0) subscriptions.unsubscribe(exited);
      visibleRef.current = new Set(visible);
    },
    [subscriptions],
  );

  const onViewableItemsChanged = useCallback(
    ({ viewableItems }: { viewableItems: ViewToken<string>[] }) => {
      const visible = viewableItems
        .map((v) => v.item)
        .filter((item): item is string => typeof item === 'string');
      if (debounceRef.current) clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(() => applyViewport(visible), VIEWPORT_DEBOUNCE_MS);
    },
    [applyViewport],
  );

  useEffect(() => {
    // Release everything when the screen unmounts.
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
      const active = [...visibleRef.current];
      if (active.length > 0) subscriptions.unsubscribe(active);
      visibleRef.current = new Set();
    };
  }, [subscriptions]);

  const renderItem = useCallback(
    ({ item }: { item: string }) => <PriceRow ticker={item} />,
    [],
  );

  return (
    <Screen padded={false} testID="screen-watchlist">
      <ConnectionBanner />
      <View
        style={[
          styles.header,
          { borderBottomColor: colors.border, paddingHorizontal: spacing.md },
        ]}
      >
        <ThemedText variant="caption" secondary style={styles.headerSymbol}>
          {t('board.symbol')}
        </ThemedText>
        <ThemedText variant="caption" secondary style={styles.headerCell}>
          {t('board.price')}
        </ThemedText>
        <ThemedText variant="caption" secondary style={styles.headerCell}>
          {t('board.change')}
        </ThemedText>
        <ThemedText variant="caption" secondary style={styles.headerCell}>
          {t('board.volume')}
        </ThemedText>
      </View>
      <FlashList
        testID="price-board-list"
        data={tickers}
        renderItem={renderItem}
        keyExtractor={(item) => item}
        onViewableItemsChanged={onViewableItemsChanged}
        viewabilityConfig={{ itemVisiblePercentThreshold: 30 }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 32,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerSymbol: { flex: 1.2 },
  headerCell: { flex: 1, textAlign: 'right' },
});
