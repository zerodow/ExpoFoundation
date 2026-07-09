import { useTranslation } from 'react-i18next';

import { Screen } from '@/shared/ui/screen';
import { ThemedText } from '@/shared/ui/themed-text';

export default function OrdersScreen() {
  const { t } = useTranslation();

  return (
    <Screen testID="screen-orders">
      <ThemedText variant="heading">{t('tabs.orders')}</ThemedText>
      <ThemedText secondary>{t('common.comingSoon')}</ThemedText>
    </Screen>
  );
}
