import { useTranslation } from 'react-i18next';

import { Screen } from '@/shared/ui/screen';
import { ThemedText } from '@/shared/ui/themed-text';

export default function WatchlistScreen() {
  const { t } = useTranslation();

  return (
    <Screen testID="screen-watchlist">
      <ThemedText variant="heading">{t('tabs.watchlist')}</ThemedText>
      <ThemedText secondary>{t('common.comingSoon')}</ThemedText>
    </Screen>
  );
}
