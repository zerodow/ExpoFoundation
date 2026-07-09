// One render per file — see login-screen-test-helpers.tsx for why.
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { apiClient } from '@/core/api/http-client';

import { LoginScreen } from '../login-screen';
import { useSessionStore } from '../session-store';
import { LoginTestProviders } from './login-screen-test-helpers';

jest.mock('expo-router', () => ({
  router: { replace: jest.fn() },
}));

describe('LoginScreen — backend failure', () => {
  it('surfaces backend failures and keeps the session unauthenticated', async () => {
    useSessionStore.setState({ status: 'unauthenticated', userName: null, backgroundedAt: null });
    jest.spyOn(apiClient, 'request').mockRejectedValueOnce(new Error('boom'));

    await render(
      <LoginTestProviders>
        <LoginScreen />
      </LoginTestProviders>,
    );

    fireEvent.changeText(screen.getByTestId('login-username'), 'demo');
    fireEvent.changeText(screen.getByTestId('login-password'), 'secret1');
    fireEvent.press(screen.getByTestId('login-submit'));

    await waitFor(() => expect(screen.getByTestId('login-error')).toBeOnTheScreen());
    expect(useSessionStore.getState().status).toBe('unauthenticated');
  });
});
