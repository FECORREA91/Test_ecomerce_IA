import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import playwright from 'eslint-plugin-playwright';

export default tseslint.config(
  {
    ignores: [
      'node_modules/**',
      'allure-results/**',
      'allure-report/**',
      'allure-history/**',
      'playwright-report/**',
      'test-results/**',
      '.auth/**',
      '.claude/**',
      'specs/**',
      '.github/**',
      '.playwright-mcp/**',
      '*.mjs',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommendedTypeChecked,
  {
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    rules: {
      '@typescript-eslint/no-floating-promises': 'error',
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/consistent-type-imports': 'error',
      'no-console': 'warn',
    },
  },
  {
    files: ['tests/**/*.ts', 'src/**/*.ts'],
    ...playwright.configs['flat/recommended'],
    rules: {
      ...playwright.configs['flat/recommended'].rules,
      'playwright/no-wait-for-timeout': 'error',
      'playwright/no-networkidle': 'error',
      'playwright/no-focused-test': 'error',
      'playwright/no-element-handle': 'error',
      'playwright/no-eval': 'error',
      'playwright/no-page-pause': 'error',
      'playwright/no-force-option': 'warn',
      'playwright/missing-playwright-await': 'error',
      'playwright/prefer-web-first-assertions': 'error',
    },
  },
  {
    // The Screenplay layer never asserts: actors perform and answer, specs assert.
    files: [
      'src/screenplay/**/*.ts',
      'src/abilities/**/*.ts',
      'src/interactions/**/*.ts',
      'src/tasks/**/*.ts',
      'src/questions/**/*.ts',
      'src/ui/**/*.ts',
    ],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: '@playwright/test',
              importNames: ['expect'],
              message: 'Assertions belong in specs, not in tasks, interactions, questions or targets.',
            },
          ],
        },
      ],
    },
  },
  {
    // Specs talk to the actor only: no Playwright imports, no selectors.
    files: ['tests/e2e/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: '@playwright/test',
              message: "Import test and expect from '@fixtures'.",
            },
          ],
        },
      ],
    },
  },
);
