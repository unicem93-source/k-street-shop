import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Vite builds the app into /dist, which Netlify serves as static files.
export default defineConfig({
  plugins: [react()],
});
