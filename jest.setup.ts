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
jest.mock('react-native-reanimated', () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- jest.mock factories cannot use static imports
  require('react-native-reanimated/mock'),
);

jest.mock('react-native-safe-area-context', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- jest.mock factories cannot use static imports
  const mock = require('react-native-safe-area-context/jest/mock');
  return mock.default ?? mock;
});
