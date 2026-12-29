import { defineConfig } from 'vite';
import { notebook } from './scripts/notebook.js';

export default defineConfig({
  base: './',
  publicDir: 'public',
  build: {
    // Keep the separately encoded media in docs/media on rebuilds.
    outDir: 'docs',
    emptyOutDir: false,
    rolldownOptions: {
      output: {
        entryFileNames: 'assets/gallery-[hash].js',
        assetFileNames: 'assets/[name]-[hash][extname]',
      },
    },
  },
  plugins: [notebook(), {
    name: 'serve-captures',
    configureServer(server) {
      server.middlewares.use((request, _, next) => {
        if (request.url?.startsWith('/media/')) request.url = '/docs' + request.url;
        next();
      });
    },
  }],
});
