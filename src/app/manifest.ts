import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'GENILANGIT HRIS',
    short_name: 'Genilangit HRIS',
    description:
      'Sistem Informasi Manajemen SDM dan Portal Absensi Karyawan Wisata Alam Genilangit, Kecamatan Poncol, Magetan.',
    start_url: '/',
    display: 'standalone',
    background_color: '#f4f6f4',
    theme_color: '#0F381E',
    icons: [
      {
        src: '/icon/192',
        sizes: '192x192',
        type: 'image/png',
      },
      {
        src: '/icon/512',
        sizes: '512x512',
        type: 'image/png',
      },
      {
        src: '/apple-icon',
        sizes: '180x180',
        type: 'image/png',
      },
    ],
  };
}
