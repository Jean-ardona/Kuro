import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    host: true,
    // Autorise les hôtes de prévisualisation Arena sans restreindre le développement local.
    allowedHosts: true,
  },
  test: {
    // Seuls les tests de src/ : le prototype est exclu.
    include: ['src/**/*.test.ts'],
  },
});
