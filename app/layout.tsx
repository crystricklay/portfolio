import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import type { CSSProperties } from 'react';
import { SITE_URL, absoluteUrl } from '@/lib/config';
import { profile } from '@/lib/content';
import { tokens, tokensAsCssVars } from '@/lib/tokens';
import './globals.css';

const geistSans = localFont({
  variable: '--font-geist-sans',
  src: [
    { path: '../node_modules/@fontsource/geist-sans/files/geist-sans-latin-400-normal.woff2', weight: '400' },
    { path: '../node_modules/@fontsource/geist-sans/files/geist-sans-latin-500-normal.woff2', weight: '500' },
    { path: '../node_modules/@fontsource/geist-sans/files/geist-sans-latin-600-normal.woff2', weight: '600' },
    { path: '../node_modules/@fontsource/geist-sans/files/geist-sans-latin-700-normal.woff2', weight: '700' },
  ],
});

const description = `${profile.name} — ${profile.role}. An apiary of the places I have worked and studied.`;

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: `${profile.name} — ${profile.role}`, template: `%s · ${profile.name}` },
  description,
  openGraph: { type: 'profile', title: `${profile.name} — ${profile.role}`, description, url: SITE_URL },
  twitter: { card: 'summary', title: `${profile.name} — ${profile.role}`, description },
};

export const viewport: Viewport = { themeColor: tokens.bgTop };

const INTRO_SEEN_SCRIPT = `try{if(sessionStorage.getItem('apiary:intro-seen')==='1')document.documentElement.dataset.introSeen='1'}catch(e){}`;

const personJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'Person',
  name: profile.name,
  jobTitle: profile.role,
  url: SITE_URL,
  image: profile.photo ? absoluteUrl(profile.photo) : undefined,
  email: `mailto:${profile.email}`,
  address: { '@type': 'PostalAddress', addressCountry: profile.location },
  sameAs: profile.socials.flatMap((s) => (s.href ? [s.href] : [])),
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html
      lang="en"
      className={geistSans.variable}
      style={tokensAsCssVars() as CSSProperties}
      suppressHydrationWarning
    >
      <head>
        {/* Hide the intro before first paint for visitors who already entered in this session. */}
        <script dangerouslySetInnerHTML={{ __html: INTRO_SEEN_SCRIPT }} />
      </head>
      <body>
        {children}
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(personJsonLd) }} />
      </body>
    </html>
  );
}
