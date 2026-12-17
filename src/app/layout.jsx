import { Geist, JetBrains_Mono, Martian_Mono } from 'next/font/google';
import { Analytics } from '@vercel/analytics/react';
import { profile, openSource } from '../data';
import './globals.css';

const sans = Geist({ subsets: ['latin'], variable: '--font-geist', display: 'swap' });
const mono = JetBrains_Mono({ subsets: ['latin'], variable: '--font-jetbrains', display: 'swap' });
const display = Martian_Mono({ subsets: ['latin'], axes: ['wdth'], variable: '--font-martian', display: 'swap' });

const SITE = 'https://radhesh.me';
const title = 'Radhesh Pai — Technical Lead & Full-Stack Developer';
const description =
  'Radhesh Pai is Technical Lead at Freelanzzers Tech and President of YENTECH: full-stack developer from Mangalore building products, AI agents and the homelab they run on.';
const social = 'Projects, hackathon wins, open-source pull requests, and the 2012 MacBook that runs them.';
const ogImage = {
  url: '/og.png',
  width: 1200,
  height: 630,
  alt: 'A terminal running neofetch: a dot-matrix portrait of Radhesh Pai beside his name and roles.',
};

export const metadata = {
  metadataBase: new URL(SITE),
  title,
  description,
  authors: [{ name: 'Radhesh Pai', url: SITE }],
  creator: 'Radhesh Pai',
  keywords: ['Radhesh Pai', 'full-stack developer', 'Mangalore', 'Freelanzzers Tech', 'YENTECH', 'portfolio'],
  alternates: { canonical: '/' },
  verification: { google: 'KZMUB26AubqL4vYUneFOakWjkEYCgMUDeaBu3pp9jCg' }, // Search Console
  icons: { icon: '/favicon.svg' },
  openGraph: {
    type: 'profile',
    url: '/',
    siteName: 'Radhesh Pai',
    title,
    description: social,
    locale: 'en_IN',
    firstName: 'Radhesh',
    lastName: 'Pai',
    images: [ogImage],
  },
  twitter: { card: 'summary_large_image', title, description: social, images: [ogImage] },
  robots: { index: true, follow: true, googleBot: { 'max-image-preview': 'large' } },
};

export const viewport = { themeColor: '#000000', width: 'device-width', initialScale: 1 };

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'ProfilePage',
  mainEntity: {
    '@type': 'Person',
    name: 'Radhesh Pai',
    url: SITE,
    image: `${SITE}/og.png`,
    jobTitle: 'Technical Lead',
    worksFor: { '@type': 'Organization', name: 'Freelanzzers Tech Private Limited' },
    alumniOf: { '@type': 'CollegeOrUniversity', name: 'Yenepoya (Deemed to be University)' },
    address: { '@type': 'PostalAddress', addressLocality: 'Mangalore', addressCountry: 'IN' },
    email: `mailto:${profile.email}`,
    sameAs: [profile.github, profile.linkedin],
    knowsAbout: ['Next.js', 'TypeScript', 'Python', 'PostgreSQL', 'Docker', 'AI agents', 'Security'],
    description: `${description} ${openSource.reduce((n, o) => n + o.prs.length, 0)} open-source pull requests merged.`,
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${sans.variable} ${mono.variable} ${display.variable}`}>
      <body>
        <noscript>
          <style>{'.out,.reveal{opacity:1!important;transform:none!important;translate:none!important}'}</style>
        </noscript>
        {children}
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
        {process.env.VERCEL && <Analytics />}
      </body>
    </html>
  );
}
