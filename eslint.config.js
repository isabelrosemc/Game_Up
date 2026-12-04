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
      globals: globals.browser,
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
  },
  {
    // Vitest configura estos globales en runtime (globals: true).
    files: ['src/**/*.test.{js,jsx}', 'src/test/**/*.{js,jsx}'],
    languageOptions: { globals: globals.vitest },
  },
  {
    // Los hooks son una parte intencional de la API de los Context Providers.
    files: ['src/context/AuthContext.jsx', 'src/context/CarritoContext.jsx'],
    rules: {
      'react-refresh/only-export-components': ['error', { allowExportNames: ['useAuth', 'useCarrito'] }],
    },
  },
])
