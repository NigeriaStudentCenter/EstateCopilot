import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: './', // relative, so it works at any path (GitHub Pages project site or a custom domain)
  plugins: [react()],
  server: { port: 5177, host: true },
});
