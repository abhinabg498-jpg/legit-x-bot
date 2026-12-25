// language: TypeScript, dashboard — root layout with premium fonts + OG banner
import type { Metadata } from 'next';
import { Inter, Manrope, Space_Grotesk } from 'next/font/google';
import './globals.css';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter', display: 'swap' });
const manrope = Manrope({ subsets: ['latin'], variable: '--font-manrope', display: 'swap' });
const spaceGrotesk = Space_Grotesk({ subsets: ['latin'], variable: '--font-display', display: 'swap' });

export const metadata: Metadata = {
  title: {
    template: '%s | LEGIT X BOTS',
    default: 'LEGIT X BOTS — Premium Discord Dashboard',
  },
  description:
    'Manage SECURE AIM X, AIM MUSIC, AIM STAY & AIM TALKS from one professional dashboard. Anti-nuke, 24/7 voice persistence, trilingual AI chat, boogie-style music playback — all in one console.',
  authors: [{ name: 'LEGIT AIM' }],
  openGraph: {
    title: 'LEGIT X BOTS — Premium Discord Dashboard',
    description:
      'Manage all 4 LEGIT X bots from one dashboard. Anti-nuke protection, 24/7 voice with screen share, trilingual AI chat, music playback with filters — premium control center.',
    url: 'https://legit-x-dashboard.vercel.app',
    siteName: 'LEGIT X BOTS',
    type: 'website',
    locale: 'en_US',
    images: [
      {
        url: '/opengraph-image.jpg',
        width: 1200,
        height: 630,
        alt: 'LEGIT X BOTS Dashboard',
        type: 'image/jpeg',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'LEGIT X BOTS — Premium Discord Dashboard',
    description: 'Manage all 4 LEGIT X bots from one premium dashboard.',
    images: ['/opengraph-image.jpg'],
  },
  robots: 'index, follow',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`dark ${inter.variable} ${manrope.variable} ${spaceGrotesk.variable}`}>
      <body className="bg-bg text-text-primary font-sans antialiased">{children}</body>
    </html>
  );
}
