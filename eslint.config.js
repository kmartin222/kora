import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      globals: globals.browser,
    },
  },
  {
    // shadcn-style UI primitives and context providers routinely export a
    // hook or a cva() variants function alongside their component — that's
    // the intended shape, not a fast-refresh hazard worth restructuring around.
    files: ['src/components/ui/**/*.tsx', 'src/app/providers/**/*.tsx'],
    rules: {
      'react-refresh/only-export-components': 'off',
    },
  },
])
