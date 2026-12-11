import type { MetadataRoute } from 'next';

// Permite instalar el panel como aplicación (escritorio y celular) desde Chrome, Edge o Safari.
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/admin',
    name: 'Monetize Resources',
    short_name: 'Monetize',
    description: 'Panel para crear y gestionar tus recursos.',
    start_url: '/admin',
    scope: '/',
    display: 'standalone',
    background_color: '#FFFFFF',
    theme_color: '#FFFFFF',
    lang: 'es',
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
