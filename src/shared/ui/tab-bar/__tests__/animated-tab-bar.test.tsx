import { fireEvent, render, screen } from '@testing-library/react-native';
import type { PropsWithChildren } from 'react';

import '@/core/i18n';

import { ThemeProvider } from '@/core/theme/theme-provider';

import { AnimatedTabBar, type AnimatedTabBarProps } from '../animated-tab-bar';

/** Minimal BottomTabBarProps double — only the fields the bar consumes. */
function makeProps(activeIndex: number) {
  const routeNames = ['index', 'portfolio', 'trade', 'orders', 'settings'];
  const titles: Record<string, string> = {
    index: 'Bảng giá',
    portfolio: 'Danh mục',
    trade: 'Đặt lệnh',
    orders: 'Lệnh',
    settings: 'Cài đặt',
  };
  const routes = routeNames.map((name) => ({ key: `${name}-key`, name }));
  const emit = jest.fn(() => ({ defaultPrevented: false }));
  const navigate = jest.fn();

  const props: AnimatedTabBarProps = {
    state: { index: activeIndex, routes },
    descriptors: Object.fromEntries(
      routes.map((r) => [r.key, { options: { title: titles[r.name] } }]),
    ),
    navigation: { emit, navigate },
  };
  return { props, emit, navigate };
}

function Providers({ children }: PropsWithChildren) {
  return <ThemeProvider>{children}</ThemeProvider>;
}

describe('AnimatedTabBar', () => {
  it('renders all five tabs with labels and both indicators', async () => {
    const { props } = makeProps(0);
    await render(
      <Providers>
        <AnimatedTabBar {...props} />
      </Providers>,
    );

    for (const name of ['index', 'portfolio', 'trade', 'orders', 'settings']) {
      expect(screen.getByTestId(`tab-${name}`)).toBeOnTheScreen();
    }
    expect(screen.getByTestId('tab-indicator')).toBeOnTheScreen();
    expect(screen.getByTestId('tab-indicator-curve')).toBeOnTheScreen();
    // Side tabs keep visible labels; the center button is icon-only.
    expect(screen.getByText('Bảng giá')).toBeOnTheScreen();
    expect(screen.queryByText('Đặt lệnh')).toBeNull();
    expect(screen.getByLabelText('Đặt lệnh')).toBeOnTheScreen();
  });

  it('navigates on tab press when not focused', async () => {
    const { props, navigate } = makeProps(0);
    await render(
      <Providers>
        <AnimatedTabBar {...props} />
      </Providers>,
    );

    fireEvent.press(screen.getByTestId('tab-orders'));
    expect(navigate).toHaveBeenCalledWith('orders');
  });

  it('does not navigate when the tab is already focused', async () => {
    const { props, navigate } = makeProps(2);
    await render(
      <Providers>
        <AnimatedTabBar {...props} />
      </Providers>,
    );

    fireEvent.press(screen.getByTestId('tab-trade'));
    expect(navigate).not.toHaveBeenCalled();
  });

  it('marks the active tab as selected for accessibility', async () => {
    const { props } = makeProps(2);
    await render(
      <Providers>
        <AnimatedTabBar {...props} />
      </Providers>,
    );

    expect(screen.getByTestId('tab-trade')).toBeSelected();
    expect(screen.getByTestId('tab-index')).not.toBeSelected();
  });
});
