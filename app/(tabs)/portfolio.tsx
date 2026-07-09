import { useTranslation } from 'react-i18next';

import { Screen } from '@/shared/ui/screen';
import { ThemedText } from '@/shared/ui/themed-text';

export default function PortfolioScreen() {
  const { t } = useTranslation();

  return (
    <Screen testID="screen-portfolio">
      <ThemedText variant="heading">{t('tabs.portfolio')}</ThemedText>
      <ThemedText secondary>{t('common.comingSoon')}</ThemedText>
    </Screen>
  );
}
