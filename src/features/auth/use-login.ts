import { useMutation } from '@tanstack/react-query';

import { apiClient } from '@/core/api/http-client';
import { loginResponseSchema, type LoginRequest } from '@/core/api/contracts/auth';
import { tokenManager } from '@/core/api/token-manager';
import { setSecureItem } from '@/core/security/secure-storage';

import { useSessionStore } from './session-store';

/** Login mutation: authenticate → persist tokens → activate session. */
export function useLogin() {
  const signIn = useSessionStore((s) => s.signIn);

  return useMutation({
    mutationFn: async (credentials: LoginRequest) => {
      const response = await apiClient.request('/auth/login', {
        method: 'POST',
        body: credentials,
        schema: loginResponseSchema,
        auth: false,
      });
      await tokenManager.setTokens(response.tokens);
      await setSecureItem('userName', response.user.name);
      return response;
    },
    onSuccess: (response) => {
      signIn(response.user.name);
    },
  });
}
