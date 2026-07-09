import { useTranslation } from 'react-i18next';

import { useTheme } from '@/core/theme/theme-provider';
import { Screen } from '@/shared/ui/screen';
import { ThemedText } from '@/shared/ui/themed-text';

import { OrderTicket } from './order-ticket';
import { useSymbols } from './use-symbols';

/** Default instrument for the vertical slice; symbol picker comes later. */
const DEFAULT_TICKER = 'FPT';

/** Center-tab screen: the trading ticket. */
export function OrderTicketScreen() {
  const { t } = useTranslation();
  const { spacing } = useTheme();
  const symbols = useSymbols();

  const symbol = symbols.data?.get(DEFAULT_TICKER);

  return (
    <Screen testID="screen-trade">
      <ThemedText variant="heading" style={{ marginBottom: spacing.md }}>
        {t('tabs.trade')}
      </ThemedText>
      {symbol ? (
        <OrderTicket symbol={symbol} />
      ) : (
        <ThemedText testID="ticket-loading" secondary>
          {t('common.loading')}
        </ThemedText>
      )}
    </Screen>
  );
}
