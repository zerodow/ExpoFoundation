/**
 * Session-invalidation signal — decouples the API layer from the auth
 * feature. http-client fires this when token refresh definitively fails
 * (expired/revoked refresh token, biometric-invalidated storage); the auth
 * feature registers the teardown handler at app start.
 */

type Handler = () => void;

const handlers = new Set<Handler>();

export const sessionInvalidation = {
  register(handler: Handler): () => void {
    handlers.add(handler);
    return () => handlers.delete(handler);
  },

  notify(): void {
    for (const handler of handlers) handler();
  },
};
