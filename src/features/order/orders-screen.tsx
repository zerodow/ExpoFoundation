import { FlashList } from '@shopify/flash-list';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import type { Order } from '@/core/api/contracts/order';
import { useTheme } from '@/core/theme/theme-provider';
import { Screen } from '@/shared/ui/screen';
import { ThemedText } from '@/shared/ui/themed-text';
import { formatPrice, formatQuantity } from '@/shared/utils/format';

import { OrderTicket } from './order-ticket';
import { sortOrdersNewestFirst, useOrdersStore } from './orders-store';
import { useSymbols } from './use-symbols';

/** Default instrument for the vertical slice; symbol picker comes later. */
const DEFAULT_TICKER = 'FPT';

function statusColor(status: Order['status'], colors: { success: string; danger: string; textSecondary: string }) {
  switch (status) {
    case 'filled':
      return colors.success;
    case 'rejected':
    case 'cancelled':
      return colors.danger;
    default:
      return colors.textSecondary;
  }
}

function OrderListItem({ order }: { order: Order }) {
  const { colors, spacing } = useTheme();
  const { t } = useTranslation();

  return (
    <View
      testID={`order-item-${order.clientOrderId}`}
      style={[styles.orderRow, { borderBottomColor: colors.border, paddingVertical: spacing.sm }]}
    >
      <View style={styles.orderMain}>
        <ThemedText variant="body" style={{ fontWeight: '600' }}>
          {order.side === 'buy' ? t('order.buy') : t('order.sell')} {order.ticker}
        </ThemedText>
        <ThemedText variant="caption" secondary>
          {order.type} · {formatQuantity(order.qty)} @{' '}
          {order.price !== undefined ? formatPrice(order.price) : 'MP'}
        </ThemedText>
      </View>
      <ThemedText
        testID={`order-status-${order.clientOrderId}`}
        variant="caption"
        style={{ color: statusColor(order.status, colors) }}
      >
        {t(`order.status.${order.status}`)}
      </ThemedText>
    </View>
  );
}

export function OrdersScreen() {
  const { t } = useTranslation();
  const { spacing } = useTheme();
  const ordersById = useOrdersStore((s) => s.orders);
  const orders = useMemo(() => sortOrdersNewestFirst(ordersById), [ordersById]);
  const symbols = useSymbols();

  const symbol = symbols.data?.get(DEFAULT_TICKER);

  return (
    <Screen testID="screen-orders">
      <ThemedText variant="heading" style={{ marginBottom: spacing.md }}>
        {t('tabs.orders')}
      </ThemedText>

      {symbol ? (
        <OrderTicket symbol={symbol} />
      ) : (
        <ThemedText testID="ticket-loading" secondary>
          {t('common.loading')}
        </ThemedText>
      )}

      <ThemedText variant="title" style={{ marginTop: spacing.lg, marginBottom: spacing.sm }}>
        {t('order.history')}
      </ThemedText>
      {orders.length === 0 ? (
        <ThemedText testID="orders-empty" secondary variant="caption">
          {t('order.empty')}
        </ThemedText>
      ) : (
        <FlashList
          testID="orders-list"
          data={orders}
          renderItem={({ item }) => <OrderListItem order={item} />}
          keyExtractor={(item) => item.clientOrderId}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  orderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  orderMain: { gap: 2 },
});
