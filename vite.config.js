import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  publicDir: false,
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
  plugins: [{
    name: 'serve-captures',
    configureServer(server) {
      server.middlewares.use((request, _, next) => {
        if (request.url?.startsWith('/media/')) request.url = '/docs' + request.url;
        next();
      });
    },
  }],
});
