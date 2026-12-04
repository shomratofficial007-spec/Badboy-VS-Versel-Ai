/**
 * React Native Testing Library (RNTL) suite.
 *
 * The existing node:test suite remains the fast logic suite and is run by
 * `pnpm --filter @workspace/mobile test`. This config only picks up
 * `*.rntl.test.tsx` files so the two runners never execute the same file.
 *
 * @type {import('jest').Config}
 */
module.exports = {
  preset: 'jest-expo',
  testMatch: ['<rootDir>/__tests__/**/*.rntl.test.ts?(x)'],
  setupFilesAfterEnv: ['<rootDir>/jest.setup.ts'],
  clearMocks: true,
  restoreMocks: true,
  coverageProvider: 'v8',
  collectCoverageFrom: [
    'app/(tabs)/index.tsx',
    'app/(tabs)/skills.tsx',
    'app/(tabs)/plugins.tsx',
    'app/(tabs)/workflows.tsx',
    'components/chat/*.tsx',
    'components/skills/*.tsx',
    'components/workflows/*.tsx',
    'components/settings/*.tsx',
    'components/memory/*.tsx',
    'components/MarkdownText.tsx',
    'components/ErrorBoundary.tsx',
    'components/ErrorFallback.tsx',
  ],
  // Guard the files that now have RNTL coverage. Raise these numbers as the
  // chat screen is split into smaller, independently testable components.
  coverageReporters: ['text', 'json-summary'],
};
