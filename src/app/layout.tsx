import type { Metadata, Viewport } from 'next';
import { GeistSans } from 'geist/font/sans';
import { GeistMono } from 'geist/font/mono';
import { Providers } from '@/components/Providers';
import '@/styles/globals.css';

export const metadata: Metadata = {
  title: {
    default: 'SoarCaster — Where Can I Fly Today?',
    template: '%s | SoarCaster',
  },
  description:
    'NSW Paragliding Site Intelligence. Find the best flyable sites based on current conditions and your skill level.',
  keywords: [
    'paragliding',
    'NSW',
    'Australia',
    'flying sites',
    'weather',
    'flyability',
    'free flight',
  ],
  authors: [{ name: 'SoarCaster' }],
  creator: 'SoarCaster',
  openGraph: {
    type: 'website',
    locale: 'en_AU',
    url: 'https://soarcaster.com',
    siteName: 'SoarCaster',
    title: 'SoarCaster — Where Can I Fly Today?',
    description:
      'NSW Paragliding Site Intelligence. Find the best flyable sites based on current conditions and your skill level.',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'SoarCaster — Where Can I Fly Today?',
    description:
      'NSW Paragliding Site Intelligence. Find the best flyable sites based on current conditions.',
  },
  robots: {
    index: true,
    follow: true,
  },
  manifest: '/manifest.json',
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#0c0a09' },
  ],
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  userScalable: true,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${GeistSans.variable} ${GeistMono.variable}`}
    >
      <head>
        {/* Preconnect to critical origins */}
        <link rel="preconnect" href="https://api.mapbox.com" />
        <link rel="preconnect" href="https://api.open-meteo.com" />
        <link rel="preconnect" href="https://api.tomorrow.io" />
        
        {/* Favicons */}
        <link rel="icon" href="/favicon.ico" sizes="any" />
        <link rel="icon" href="/icon.svg" type="image/svg+xml" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
      </head>
      <body className="min-h-screen bg-background font-sans antialiased">
        <Providers>
          {children}
        </Providers>
      </body>
    </html>
  );
}
