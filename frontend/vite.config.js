import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Same port for dev and preview so it always matches the backend's CORS setting.
export default defineConfig({
  plugins: [react()],
  server: { port: 5173, strictPort: true },
  preview: { port: 5173, strictPort: true },
});
