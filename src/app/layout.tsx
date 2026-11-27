import type { Metadata } from 'next';
import { Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';
import { HrisProvider } from '@/context/HrisContext';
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
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className={plusJakarta.variable}>
      <body className="font-sans bg-slate-50 text-slate-900 antialiased min-h-screen flex flex-col">
        <HrisProvider>
          <AppShell>{children}</AppShell>
        </HrisProvider>
      </body>
    </html>
  );
}
