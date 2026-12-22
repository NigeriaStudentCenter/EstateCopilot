import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  // text is translated as it is drawn: every element is built through src/i18n/jsx-runtime.ts.
  // A path from the project root, not an alias: an alias is pre-bundled in development, which gives it its own copy of the dictionary.
  plugins: [react({ jsxImportSource: '/src/i18n' })],
  server: { port: 5176, host: true },
});
