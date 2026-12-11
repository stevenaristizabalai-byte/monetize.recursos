import type { Metadata, Viewport } from 'next';
import './globals.css';
import { siteUrl } from '@/lib/env';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: 'Monetize Resources', template: '%s — Monetize' },
  description: 'Aprende. Construye. Automatiza. Monetiza.',
  icons: { icon: '/brand/logo-simbolo.png', apple: '/icons/apple-touch-icon.png' },
  appleWebApp: { capable: true, title: 'Monetize', statusBarStyle: 'default' },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#FFFFFF',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
