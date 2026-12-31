import localFont from 'next/font/local';
import { IBM_Plex_Sans } from 'next/font/google';
import { Providers } from '@/components/Providers';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { BottomNav } from '@/components/BottomNav';
import { SiteMotion } from '@/components/SiteMotion';
import './globals.css';

const moyasarSans = localFont({
  src: './fonts/MoyasarSans-Variable.woff2',
  variable: '--font-ar-face',
  weight: '300 700',
  display: 'swap',
  adjustFontFallback: false,
});

const plexEn = IBM_Plex_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-en-face',
});

export const metadata = {
  title: 'Sabeel Market | سوق سبيل',
  description: 'A Saudi market for craft from productive families and NGOs.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" dir="ltr" className={`${moyasarSans.variable} ${plexEn.variable}`}>
      <body>
        <Providers>
          <Header />
          <SiteMotion>
            <main id="content">{children}</main>
          </SiteMotion>
          <Footer />
          <BottomNav />
        </Providers>
      </body>
    </html>
  );
}
