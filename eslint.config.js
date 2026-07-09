const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');
const globals = require('globals');

module.exports = defineConfig([
  expoConfig,
  {
    // Node-side harness scripts (Flashlight budget checker + its tests).
    files: ['e2e/scripts/**/*.{js,cjs}'],
    languageOptions: {
      globals: { ...globals.node, ...globals.jest },
    },
  },
  {
    ignores: [
      'dist/*',
      'node_modules/*',
      '.expo/*',
      'coverage/*',
      'ios/*',
      'android/*',
      '.claude/**',
      'plans/**',
      'worktrees/**',
      'external/**',
    ],
  },
]);
