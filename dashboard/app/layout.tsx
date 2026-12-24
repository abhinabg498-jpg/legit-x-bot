// language: TypeScript, dashboard — root layout with safe fallbacks
import type { Metadata } from 'next';
import { Inter, Manrope } from 'next/font/google';
import './globals.css';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter', display: 'swap' });
const manrope = Manrope({ subsets: ['latin'], variable: '--font-manrope', display: 'swap' });

export const metadata: Metadata = {
  title: 'LEGIT X BOTS — Dashboard',
  description: 'LEGIT X BOTS control center — Discord server protection, music, voice persistence, and AI chat.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`dark ${inter.variable} ${manrope.variable}`}>
      <body className="bg-bg text-text-primary font-sans antialiased">{children}</body>
    </html>
  );
}
