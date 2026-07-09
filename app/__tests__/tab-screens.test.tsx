import '@/core/i18n';

import { render, screen } from '@testing-library/react-native';
import type { PropsWithChildren } from 'react';

import { ThemeProvider } from '@/core/theme/theme-provider';

import PortfolioScreen from '../(tabs)/portfolio';
import SettingsScreen from '../(tabs)/settings';

function Providers({ children }: PropsWithChildren) {
  return <ThemeProvider>{children}</ThemeProvider>;
}

// Watchlist and orders tabs are covered by their feature suites (they need
// realtime/query providers); the static tabs smoke-test here.
describe('tab screens smoke', () => {
  it.each([
    ['screen-portfolio', PortfolioScreen, 'Danh mục'],
    ['screen-settings', SettingsScreen, 'Cài đặt'],
  ] as const)('%s renders its heading', async (testId, Component, heading) => {
    await render(
      <Providers>
        <Component />
      </Providers>,
    );
    expect(screen.getByTestId(testId)).toBeOnTheScreen();
    expect(screen.getByText(heading)).toBeOnTheScreen();
  });
});
