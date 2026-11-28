import type { Metadata, Viewport } from 'next';
import { Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';
import { ThemeProvider } from '@/context/ThemeContext';
import { HrisProvider } from '@/context/HrisContext';
import { AuthProvider } from '@/context/AuthContext';
import { AppShell } from '@/components/AppShell';

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-plus-jakarta',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'GENILANGIT HRIS | Sistem Informasi SDM Wisata Alam Genilangit',
  description:
    'Sistem Informasi Manajemen Sumber Daya Manusia untuk Wisata Alam Genilangit, Kecamatan Poncol, Kabupaten Magetan.',
  appleWebApp: {
    capable: true,
    title: 'Genilangit HRIS',
    statusBarStyle: 'default',
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#0F381E' },
    { media: '(prefers-color-scheme: dark)', color: '#09130D' },
  ],
};

const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem('GENILANGIT_THEME');if(t==='dark'||(!t&&window.matchMedia('(prefers-color-scheme: dark)').matches)){document.documentElement.classList.add('dark');}}catch(e){}})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className={plusJakarta.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="font-sans bg-[var(--bg-canvas)] text-[var(--text-primary)] antialiased min-h-screen flex flex-col">
        <ThemeProvider>
          <HrisProvider>
            <AuthProvider>
              <AppShell>{children}</AppShell>
            </AuthProvider>
          </HrisProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
