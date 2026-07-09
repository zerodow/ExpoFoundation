import i18n from '../index';

describe('i18n', () => {
  it('defaults to Vietnamese', () => {
    expect(i18n.language).toBe('vi');
    expect(i18n.t('tabs.watchlist')).toBe('Bảng giá');
  });

  it('falls back to English for the en locale', async () => {
    await i18n.changeLanguage('en');
    expect(i18n.t('tabs.watchlist')).toBe('Watchlist');
    await i18n.changeLanguage('vi');
  });

  it('has matching keys across locales', () => {
    const vi = i18n.getResourceBundle('vi', 'translation') as Record<string, unknown>;
    const en = i18n.getResourceBundle('en', 'translation') as Record<string, unknown>;
    const flatten = (obj: Record<string, unknown>, prefix = ''): string[] =>
      Object.entries(obj).flatMap(([k, v]) =>
        v && typeof v === 'object'
          ? flatten(v as Record<string, unknown>, `${prefix}${k}.`)
          : [`${prefix}${k}`],
      );
    expect(flatten(vi).sort()).toEqual(flatten(en).sort());
  });
});
