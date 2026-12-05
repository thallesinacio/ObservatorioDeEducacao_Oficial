// Site estático do Observatório. Os dados vêm de public/data (gerados por
// "python -m observatorio exportar site"); o navegador nunca acessa o banco.
import { defineConfig } from 'astro/config';
import preact from '@astrojs/preact';
import tailwindcss from '@tailwindcss/vite';

// GitHub Pages publica em /<repositório>/. Em outro host (Vercel, Netlify, domínio próprio) use SITE_BASE=/
const base = process.env.SITE_BASE ?? '/ObservatorioDeEducacao_Oficial/';
const site = process.env.SITE_URL ?? 'https://thallesinacio.github.io';

export default defineConfig({
  site,
  base,
  trailingSlash: 'ignore',
  integrations: [preact()],
  build: { inlineStylesheets: 'auto' },
  vite: { plugins: [tailwindcss()] },
});
