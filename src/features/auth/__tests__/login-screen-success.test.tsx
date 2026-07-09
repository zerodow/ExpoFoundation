// One render per file — see login-screen-test-helpers.tsx for why.
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { apiClient } from '@/core/api/http-client';

import { LoginScreen } from '../login-screen';
import { useSessionStore } from '../session-store';
import { LoginTestProviders, loginResponseFixture } from './login-screen-test-helpers';

jest.mock('expo-router', () => ({
  router: { replace: jest.fn() },
}));

// eslint-disable-next-line @typescript-eslint/no-require-imports -- typed access to the mock above
const routerMock = require('expo-router').router as { replace: jest.Mock };

describe('LoginScreen — success', () => {
  it('signs in with valid credentials and activates the session', async () => {
    useSessionStore.setState({ status: 'unauthenticated', userName: null, backgroundedAt: null });
    const requestSpy = jest
      .spyOn(apiClient, 'request')
      .mockResolvedValueOnce(loginResponseFixture);

    await render(
      <LoginTestProviders>
        <LoginScreen />
      </LoginTestProviders>,
    );

    fireEvent.changeText(screen.getByTestId('login-username'), 'demo');
    fireEvent.changeText(screen.getByTestId('login-password'), 'secret1');
    fireEvent.press(screen.getByTestId('login-submit'));

    await waitFor(() => expect(useSessionStore.getState().status).toBe('active'));
    expect(useSessionStore.getState().userName).toBe('demo');
    expect(requestSpy).toHaveBeenCalledWith(
      '/auth/login',
      expect.objectContaining({ method: 'POST', auth: false }),
    );
    await waitFor(() => expect(routerMock.replace).toHaveBeenCalledWith('/(tabs)'));
  });
});
