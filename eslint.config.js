import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import reactHooks from 'eslint-plugin-react-hooks';

/**
 * Границы слоёв (см. docs/ARCHITECTURE.md):
 * - entities: только чистые модели и функции, без React, без server, без других слоёв.
 * - server: имитация бэкенда, без React и без UI. Снаружи — только через server/api.
 * - UI (app, pages, features, shared): к server — только через server/api и типы.
 */
const UI_LAYERS = ['src/app/**', 'src/pages/**', 'src/features/**', 'src/shared/**'];

export default tseslint.config(
  { ignores: ['dist/**', 'dist-offline-tmp/**', 'release/**', 'node_modules/**', 'FORME-офлайн/**', 'playwright-report/**', 'test-results/**'] },
  js.configs.recommended,
  // Глобалы браузера и Node проверяет TypeScript (typecheck), поэтому no-undef отключён для TS.
  { files: ['**/*.{ts,tsx}'], rules: { 'no-undef': 'off' } },
  { files: ['**/*.{js,mjs,cjs}'], languageOptions: { globals: { console: 'readonly', process: 'readonly', Buffer: 'readonly', setTimeout: 'readonly', fetch: 'readonly', __dirname: 'readonly' } } },
  ...tseslint.configs.recommendedTypeChecked.map((c) => ({ ...c, files: ['src/**/*.{ts,tsx}', 'tests/**/*.{ts,tsx}'] })),
  {
    files: ['src/**/*.{ts,tsx}', 'tests/**/*.{ts,tsx}'],
    languageOptions: {
      parserOptions: { project: './tsconfig.json', tsconfigRootDir: import.meta.dirname },
    },
    plugins: { 'react-hooks': reactHooks },
    rules: {
      ...reactHooks.configs.recommended.rules,
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/ban-ts-comment': ['error', { 'ts-ignore': true, 'ts-expect-error': false, 'ts-nocheck': true }],
      '@typescript-eslint/no-non-null-assertion': 'error',
      '@typescript-eslint/no-floating-promises': 'error',
      '@typescript-eslint/no-misused-promises': 'error',
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
      'no-restricted-syntax': ['error', { selector: "CallExpression[callee.object.name='window'][callee.property.name='location']", message: 'Используйте navigate() из react-router вместо window.location.' }],
    },
  },
  {
    files: ['src/entities/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': ['error', {
        patterns: [
          { group: ['react', 'react-dom', 'react-router', 'react/*', 'react-dom/*', 'react-router/*'], message: 'entities не зависит от React.' },
          { group: ['@/app/**', '@/pages/**', '@/features/**', '@/shared/**', '@/server/**', '@/data/**', '@/config/**'], message: 'entities не импортирует другие слои (модели между собой — можно).' },
        ],
      }],
    },
  },
  {
    files: ['src/server/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': ['error', {
        patterns: [
          { group: ['react', 'react-dom', 'react-router', 'react/*', 'react-dom/*', 'react-router/*', 'lucide-react'], message: 'server не зависит от React и UI.' },
          { group: ['@/app/**', '@/pages/**', '@/features/**', '@/shared/**'], message: 'server не импортирует UI-слои.' },
        ],
      }],
    },
  },
  {
    files: UI_LAYERS,
    rules: {
      'no-restricted-imports': ['error', {
        patterns: [
          { group: ['@/server/services/**', '@/server/db/**', '@/server/security/**', '@/server/seed/**'], message: 'UI обращается к данным только через @/server/api.' },
        ],
      }],
    },
  },
);
