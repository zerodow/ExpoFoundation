import { zodResolver } from '@hookform/resolvers/zod';
import { useMemo, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import type { Symbol } from '@/core/api/contracts/market';
import { usePreventScreenCapture } from '@/core/security/screen-protection';
import { useTheme } from '@/core/theme/theme-provider';
import { ThemedText } from '@/shared/ui/themed-text';

import { createOrderFormSchema, type OrderFormValues } from './order-form';
import { usePlaceOrder } from './use-place-order';

interface OrderTicketProps {
  symbol: Symbol;
}

/** Buy/sell ticket for one instrument. Biometric confirm before send. */
export function OrderTicket({ symbol }: OrderTicketProps) {
  usePreventScreenCapture('order-ticket');
  const { t } = useTranslation();
  const { colors, spacing, market } = useTheme();
  const placeOrder = usePlaceOrder(symbol.ticker);
  const [feedback, setFeedback] = useState<string | null>(null);

  const schema = useMemo(() => createOrderFormSchema(symbol), [symbol]);

  const { control, handleSubmit, watch, setValue, formState } = useForm<OrderFormValues>({
    resolver: zodResolver(schema),
    defaultValues: { side: 'buy', type: 'LO', qty: 100, price: symbol.refPrice },
  });

  const side = watch('side');
  const type = watch('type');

  const onSubmit = handleSubmit(async (values) => {
    setFeedback(null);
    const result = await placeOrder(values, t('order.confirmPrompt', { ticker: symbol.ticker }));
    const feedbackByResult = {
      sent: t('order.sent'),
      'biometric-cancelled': t('order.cancelled'),
      'not-connected': t('order.notConnected'),
    } as const;
    setFeedback(feedbackByResult[result]);
  });

  const inputStyle = {
    borderColor: colors.border,
    color: colors.textPrimary,
    backgroundColor: colors.surface,
  };

  const toggle = (
    testID: string,
    active: boolean,
    label: string,
    onPress: () => void,
    activeColor: string,
  ) => (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      onPress={onPress}
      style={[
        styles.toggle,
        { borderColor: active ? activeColor : colors.border },
        active && { backgroundColor: activeColor },
      ]}
    >
      <ThemedText style={active ? styles.toggleActiveLabel : undefined}>{label}</ThemedText>
    </Pressable>
  );

  return (
    <View testID="order-ticket" style={[styles.card, { borderColor: colors.border, padding: spacing.md }]}>
      <ThemedText variant="title" style={{ marginBottom: spacing.sm }}>
        {symbol.ticker}
      </ThemedText>

      <View style={[styles.row, { marginBottom: spacing.sm }]}>
        {toggle('order-side-buy', side === 'buy', t('order.buy'), () => setValue('side', 'buy'), market.up)}
        {toggle('order-side-sell', side === 'sell', t('order.sell'), () => setValue('side', 'sell'), market.down)}
        {toggle('order-type-lo', type === 'LO', 'LO', () => setValue('type', 'LO'), colors.accent)}
        {toggle('order-type-mp', type === 'MP', 'MP', () => setValue('type', 'MP'), colors.accent)}
      </View>

      <Controller
        control={control}
        name="qty"
        render={({ field: { onChange, value } }) => (
          <TextInput
            testID="order-qty"
            style={[styles.input, inputStyle, { marginBottom: spacing.xs }]}
            keyboardType="number-pad"
            placeholder={t('order.qty')}
            placeholderTextColor={colors.textSecondary}
            value={Number.isFinite(value) ? String(value) : ''}
            onChangeText={(text) => onChange(text === '' ? Number.NaN : Number(text))}
          />
        )}
      />
      {formState.errors.qty ? (
        <ThemedText testID="order-qty-error" variant="caption" style={{ color: colors.danger }}>
          {formState.errors.qty.message}
        </ThemedText>
      ) : null}

      {type === 'LO' ? (
        <>
          <Controller
            control={control}
            name="price"
            render={({ field: { onChange, value } }) => (
              <TextInput
                testID="order-price"
                style={[styles.input, inputStyle, { marginBottom: spacing.xs }]}
                keyboardType="number-pad"
                placeholder={t('order.price')}
                placeholderTextColor={colors.textSecondary}
                value={value !== undefined && Number.isFinite(value) ? String(value) : ''}
                onChangeText={(text) => onChange(text === '' ? undefined : Number(text))}
              />
            )}
          />
          {formState.errors.price ? (
            <ThemedText testID="order-price-error" variant="caption" style={{ color: colors.danger }}>
              {formState.errors.price.message}
            </ThemedText>
          ) : null}
        </>
      ) : null}

      <Pressable
        testID="order-submit"
        accessibilityRole="button"
        // Double-taps during the biometric prompt would mint fresh
        // clientOrderIds → duplicate orders (review M4).
        disabled={formState.isSubmitting}
        onPress={onSubmit}
        style={[
          styles.submit,
          {
            backgroundColor: side === 'buy' ? market.up : market.down,
            marginTop: spacing.sm,
            opacity: formState.isSubmitting ? 0.6 : 1,
          },
        ]}
      >
        <ThemedText style={styles.toggleActiveLabel}>
          {side === 'buy' ? t('order.placeBuy') : t('order.placeSell')}
        </ThemedText>
      </Pressable>

      {feedback ? (
        <ThemedText testID="order-feedback" variant="caption" secondary style={{ marginTop: spacing.xs }}>
          {feedback}
        </ThemedText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: 8 },
  row: { flexDirection: 'row', gap: 8 },
  toggle: {
    flex: 1,
    height: 36,
    borderWidth: 1,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toggleActiveLabel: { color: '#ffffff', fontWeight: '600' },
  input: { height: 44, borderWidth: 1, borderRadius: 6, paddingHorizontal: 10, fontSize: 15 },
  submit: { height: 44, borderRadius: 6, alignItems: 'center', justifyContent: 'center' },
});
