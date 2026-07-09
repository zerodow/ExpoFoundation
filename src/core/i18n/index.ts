import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import en from './locales/en.json';
import vi from './locales/vi.json';

// Default vi, fallback en. Device-locale detection (expo-localization) is a
// deliberate later addition — the product targets the VN market first.
// eslint-disable-next-line import/no-named-as-default-member -- official i18next init idiom
void i18n.use(initReactI18next).init({
  resources: {
    vi: { translation: vi },
    en: { translation: en },
  },
  lng: 'vi',
  fallbackLng: 'en',
  interpolation: {
    // React already escapes rendered strings.
    escapeValue: false,
  },
});

export default i18n;
