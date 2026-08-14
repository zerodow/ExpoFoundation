// Global test setup. Keep minimal — add module mocks here only when a real
// native boundary forces it.

// Official jest mock — components using useSafeAreaInsets render with zero
// insets instead of requiring a SafeAreaProvider with real metrics.
// Official mocks — animations resolve instantly, no native worklets runtime
// needed under jest. Worklets must be mocked BEFORE reanimated loads it.
jest.mock('react-native-worklets', () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- jest.mock factories cannot use static imports
  require('react-native-worklets/lib/module/mock'),
);
jest.mock('react-native-reanimated', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- jest.mock factories cannot use static imports
  const mock = require('react-native-reanimated/mock');
  return {
    ...mock,
    // The official mock omits useFrameCallback; stub it so components driving a
    // UI-thread frame loop mount under jest without actually running the loop.
    useFrameCallback: () => ({ setActive: () => {}, isActive: false }),
  };
});

// expo-router pulls in Metro-only entry wiring that throws under plain jest.
// Components consume only the imperative `router`, so a light stub is enough.
jest.mock('expo-router', () => {
  const noop = (): void => {};
  const Null = (): null => null;
  const stackLike = Object.assign((): null => null, { Screen: Null });
  return {
    router: { push: noop, back: noop, replace: noop, navigate: noop, dismiss: noop },
    useRouter: () => ({ push: noop, back: noop, replace: noop, navigate: noop, dismiss: noop }),
    useFocusEffect: noop,
    Redirect: Null,
    Link: ({ children }: { children?: unknown }) => children ?? null,
    Stack: stackLike,
    Tabs: stackLike,
  };
});

jest.mock('react-native-safe-area-context', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- jest.mock factories cannot use static imports
  const mock = require('react-native-safe-area-context/jest/mock');
  return mock.default ?? mock;
});

// In-memory secure store — tests exercise the wrapper's real logic while the
// native Keychain/Keystore boundary stays fake.
jest.mock('expo-secure-store', () => {
  const store = new Map<string, string>();
  return {
    getItemAsync: jest.fn(async (key: string) => store.get(key) ?? null),
    setItemAsync: jest.fn(async (key: string, value: string) => {
      store.set(key, value);
    }),
    deleteItemAsync: jest.fn(async (key: string) => {
      store.delete(key);
    }),
    // Default to a device that can honour requireAuthentication; suites that
    // exercise the degraded path override this per test.
    canUseBiometricAuthentication: jest.fn(() => true),
    /** Test helper to reset state between suites. */
    __reset: () => store.clear(),
  };
});

jest.mock('expo-local-authentication', () => ({
  hasHardwareAsync: jest.fn(async () => true),
  isEnrolledAsync: jest.fn(async () => true),
  authenticateAsync: jest.fn(async () => ({ success: true })),
}));

jest.mock('expo-crypto', () => {
  let counter = 0;
  return {
    randomUUID: jest.fn(() => `test-uuid-${String(++counter).padStart(4, '0')}`),
  };
});
