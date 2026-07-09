// Global test setup. Keep minimal — add module mocks here only when a real
// native boundary forces it.

// Official jest mock — components using useSafeAreaInsets render with zero
// insets instead of requiring a SafeAreaProvider with real metrics.
jest.mock('react-native-safe-area-context', () => {
  const mock = require('react-native-safe-area-context/jest/mock');
  return mock.default ?? mock;
});
