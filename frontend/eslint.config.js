import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{js,jsx}'],
    extends: [
      js.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
      parserOptions: {
        ecmaVersion: 'latest',
        ecmaFeatures: { jsx: true },
        sourceType: 'module',
      },
    },
    rules: {
      'no-unused-vars': ['error', { varsIgnorePattern: '^[A-Z_]' }],
    },
  },
  {
    // Cloudflare Pages Functions는 워커 런타임에서 실행. HTMLRewriter는 런타임 내장 전역
    files: ['functions/**/*.js'],
    languageOptions: {
      globals: { ...globals.serviceworker, HTMLRewriter: 'readonly' },
    },
  },
  {
    files: ['test/**/*.js'],
    languageOptions: {
      globals: globals.node,
    },
  },
])
