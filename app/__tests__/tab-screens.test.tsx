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
// realtime/query providers). The portfolio/settings tabs currently host the
// performance experiments; smoke-test that they mount with their heading.
describe('tab screens smoke', () => {
  it.each([
    ['screen-perf-list', PortfolioScreen, 'Danh sách lớn'],
    ['screen-perf-anim', SettingsScreen, 'Animation phức tạp'],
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
