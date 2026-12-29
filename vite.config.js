import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';

export default defineConfig(({ mode }) => ({
  plugins: [react()],
  server: {
    port: 5173, strictPort: true,
    // From .env.development or .env.staging; .env.local or the command line can replace it.
    proxy: { '/api': { target: loadEnv(mode, import.meta.dirname, 'BACKEND_').BACKEND_URL || 'http://127.0.0.1:4101', changeOrigin: true } },
  },
}));
