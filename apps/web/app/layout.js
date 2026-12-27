import { IBM_Plex_Sans, IBM_Plex_Sans_Arabic } from 'next/font/google';
import { Providers } from '@/components/Providers';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import './globals.css';

const plexAr = IBM_Plex_Sans_Arabic({
  subsets: ['arabic'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-ar',
});

const plex = IBM_Plex_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-en',
});

export const metadata = {
  title: 'Sabeel Market',
  description: 'Arabic-first halal marketplace with social impact',
};

export default function RootLayout({ children }) {
  return (
    <html lang="ar" dir="rtl" className={`${plexAr.variable} ${plex.variable}`}>
      <body>
        <Providers>
          <Header />
          <main>{children}</main>
          <Footer />
        </Providers>
      </body>
    </html>
  );
}
