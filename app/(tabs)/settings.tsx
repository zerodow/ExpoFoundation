import { useTranslation } from 'react-i18next';

import { Screen } from '@/shared/ui/screen';
import { ThemedText } from '@/shared/ui/themed-text';

export default function SettingsScreen() {
  const { t } = useTranslation();

  return (
    <Screen testID="screen-settings">
      <ThemedText variant="heading">{t('tabs.settings')}</ThemedText>
      <ThemedText secondary>{t('common.comingSoon')}</ThemedText>
    </Screen>
  );
}
