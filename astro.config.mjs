// @ts-check
import { defineConfig } from 'astro/config';

// Puerto 4326: 4321 reservado al blog y 4325/4340 a otros proyectos.
export default defineConfig({
  site: 'https://avelrom.github.io',
  build: {
    inlineStylesheets: 'always',
  },
  redirects: {
    '/quienes-somos': '/#quienes-somos',
  },
  server: {
    host: true,
    port: 4326,
  },
  vite: {
    server: {
      allowedHosts: ['.ts.net', 'localhost', '127.0.0.1'],
    },
  },
});
