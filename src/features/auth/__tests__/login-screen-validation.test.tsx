// One render per file — see login-screen-test-helpers.tsx for why.
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { apiClient } from '@/core/api/http-client';

import { LoginScreen } from '../login-screen';
import { useSessionStore } from '../session-store';
import { LoginTestProviders } from './login-screen-test-helpers';

jest.mock('expo-router', () => ({
  router: { replace: jest.fn() },
}));

describe('LoginScreen — validation', () => {
  it('shows validation errors and never calls the API on invalid input', async () => {
    useSessionStore.setState({ status: 'unauthenticated', userName: null, backgroundedAt: null });
    const requestSpy = jest.spyOn(apiClient, 'request');

    await render(
      <LoginTestProviders>
        <LoginScreen />
      </LoginTestProviders>,
    );

    fireEvent.changeText(screen.getByTestId('login-username'), 'ab'); // too short
    fireEvent.changeText(screen.getByTestId('login-password'), '123'); // too short
    fireEvent.press(screen.getByTestId('login-submit'));

    await waitFor(() => expect(screen.getByTestId('login-username-error')).toBeOnTheScreen());
    expect(screen.getByTestId('login-password-error')).toBeOnTheScreen();
    expect(requestSpy).not.toHaveBeenCalled();
    expect(useSessionStore.getState().status).toBe('unauthenticated');
  });
});
