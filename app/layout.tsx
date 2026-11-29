import type { Metadata, Viewport } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import type { CSSProperties } from 'react';
import { SITE_URL } from '@/lib/config';
import { profile } from '@/lib/content';
import { tokens, tokensAsCssVars } from '@/lib/tokens';
import './globals.css';

const geistSans = Geist({ variable: '--font-geist-sans', subsets: ['latin'] });
const geistMono = Geist_Mono({ variable: '--font-geist-mono', subsets: ['latin'] });

const description = `${profile.name} — ${profile.role}. An apiary of the places I have worked and studied.`;

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: `${profile.name} — ${profile.role}`, template: `%s · ${profile.name}` },
  description,
  openGraph: { type: 'profile', title: `${profile.name} — ${profile.role}`, description, url: SITE_URL },
  twitter: { card: 'summary', title: `${profile.name} — ${profile.role}`, description },
};

export const viewport: Viewport = { themeColor: tokens.bgTop };

const personJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'Person',
  name: profile.name,
  jobTitle: profile.role,
  url: SITE_URL,
  email: `mailto:${profile.email}`,
  address: { '@type': 'PostalAddress', addressCountry: profile.location },
  sameAs: profile.socials.flatMap((s) => (s.href ? [s.href] : [])),
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable}`} style={tokensAsCssVars() as CSSProperties}>
      <body>
        {children}
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(personJsonLd) }} />
      </body>
    </html>
  );
}
