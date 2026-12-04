/**
 * Future RNTL / Jest path for UI tests.
 * Not required for the current node:test suite.
 *
 * Enable after:
 *   pnpm --filter @workspace/mobile add -D jest jest-expo @testing-library/react-native @testing-library/jest-native
 * and run: pnpm --filter @workspace/mobile exec jest
 */
module.exports = {
  preset: 'jest-expo',
  testMatch: ['**/__tests__/**/*.rntl.test.[jt]s?(x)'],
  setupFilesAfterEnv: ['@testing-library/jest-native/extend-expect'],
  transformIgnorePatterns: [
    'node_modules/(?!((jest-)?react-native|@react-native(-community)?)|expo(nent)?|@expo(nent)?/.*|@expo-google-fonts/.*|react-navigation|@react-navigation/.*|@unimodules/.*|unimodules|sentry-expo|native-base|react-native-svg)',
  ],
};
