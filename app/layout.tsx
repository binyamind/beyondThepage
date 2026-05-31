import type { Metadata } from 'next';
import { Lora, DM_Sans } from 'next/font/google';
import './globals.css';

const lora = Lora({
  variable: '--font-display',
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  style: ['normal', 'italic'],
  display: 'swap',
});

const dmSans = DM_Sans({
  variable: '--font-body',
  subsets: ['latin'],
  weight: ['400', '500'],
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Beyond the Page — Which Hogwarts House Are You?',
  description:
    'Get a personalized Harry Potter story and discover your Hogwarts house. Shareable in seconds.',
  openGraph: {
    title: 'Beyond the Page — Which Hogwarts House Are You?',
    description: 'Get a personalized Harry Potter story and discover your Hogwarts house.',
    type: 'website',
  },
  twitter: {
    card: 'summary',
    title: 'Beyond the Page — Which Hogwarts House Are You?',
    description: 'Get a personalized Harry Potter story and discover your Hogwarts house.',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${lora.variable} ${dmSans.variable} antialiased`}
        style={{ background: 'var(--bg)', height: '100%' }}
      >
        {children}
      </body>
    </html>
  );
}
