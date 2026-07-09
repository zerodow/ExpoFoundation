import { render, renderHook, screen } from '@testing-library/react-native';
import type { PropsWithChildren } from 'react';
import { Text } from 'react-native';

import { ThemeProvider, useTheme } from '../theme-provider';
import { lightColors, marketColors } from '../tokens';

function Probe() {
  const { colors, market } = useTheme();
  return (
    <>
      <Text testID="bg">{colors.background}</Text>
      <Text testID="up">{market.up}</Text>
    </>
  );
}

describe('ThemeProvider', () => {
  it('provides light theme tokens by default in tests', async () => {
    await render(
      <ThemeProvider>
        <Probe />
      </ThemeProvider>,
    );
    expect(screen.getByTestId('bg')).toHaveTextContent(lightColors.background);
    expect(screen.getByTestId('up')).toHaveTextContent(marketColors.up);
  });

  it('exposes spacing and typography scales', async () => {
    const wrapper = ({ children }: PropsWithChildren) => <ThemeProvider>{children}</ThemeProvider>;
    const { result } = await renderHook(() => useTheme(), { wrapper });
    expect(result.current.spacing.lg).toBe(16);
    expect(result.current.typography.sizes.md).toBe(15);
  });

  it('throws when used outside the provider', async () => {
    // Suppress React error boundary noise for the expected throw.
    const spy = jest.spyOn(console, 'error').mockImplementation(() => {});
    await expect(renderHook(() => useTheme())).rejects.toThrow('useTheme must be used inside');
    spy.mockRestore();
  });
});
