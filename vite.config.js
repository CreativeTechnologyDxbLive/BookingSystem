import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  base: process.env.GITHUB_ACTIONS ? '/BookingSystem/' : '/',
  server: {
    proxy: {
      '/api/outlook-calendar': {
        target: 'https://outlook.live.com',
        changeOrigin: true,
        rewrite: () => '/owa/calendar/00000000-0000-0000-0000-000000000000/d45fbdf7-c3e3-4fe3-bade-203ae1567238/cid-46123DFF10E4B8DD/calendar.ics',
      },
    },
  },
});
