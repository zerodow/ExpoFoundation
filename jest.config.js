/** Jest config — jest-expo preset handles RN/Expo transforms. */
module.exports = {
  preset: 'jest-expo',
  // Plain fs crawling — deterministic locally and in CI, avoids watchman state.
  watchman: false,
  setupFilesAfterEnv: ['<rootDir>/jest.setup.ts'],
  testPathIgnorePatterns: [
    '/node_modules/',
    '/.expo/',
    '/plans/',
    '/e2e/',
    '/.claude/',
    '-test-helpers\\.tsx?$',
  ],
  // Coverage gate applies to infra + pure logic only. UI screens are measured
  // by their own tests but not held to the numeric threshold.
  collectCoverageFrom: [
    'src/core/**/*.{ts,tsx}',
    'src/shared/utils/**/*.ts',
    '!**/__tests__/**',
    '!**/__perf__/**',
    '!**/*.d.ts',
  ],
  coverageThreshold: {
    global: {
      branches: 80,
      functions: 80,
      lines: 80,
      statements: 80,
    },
  },
};
