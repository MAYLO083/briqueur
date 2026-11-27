import { defineConfig } from 'vite';

// base './' : l'application fonctionne sur n'importe quel hébergement statique gratuit
// (GitHub Pages, Cloudflare Pages, Netlify...) sans serveur.
export default defineConfig({
  base: './',
  build: { chunkSizeWarningLimit: 1500 },
});
