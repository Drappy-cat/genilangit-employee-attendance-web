export interface GenilangitScenicPhoto {
  readonly id: string;
  readonly src: string;
  readonly alt: string;
  readonly title: string;
  readonly location: string;
  readonly capturedLabel: string;
  readonly year: number;
  readonly width: number;
  readonly height: number;
  readonly credit: string;
}

/**
 * Verified landscape photographs of Wisata Alam Genilangit (Poncol, Magetan),
 * curated from 2024-2026 documentation and served statically from public/images/genilangit/.
 */
export const GENILANGIT_SCENIC_PHOTOS: readonly GenilangitScenicPhoto[] = [
  {
    id: 'taman-2026',
    src: '/images/genilangit/genilangit-taman-2026.jpg',
    alt: 'Papan nama Genilangit di tengah hutan pinus Taman Wisata Genilangit yang diterangi cahaya pagi',
    title: 'Landmark Utama Taman Wisata Genilangit',
    location: 'Desa Genilangit, Kec. Poncol, Magetan',
    capturedLabel: 'Sep 2026',
    year: 2026,
    width: 1200,
    height: 856,
    credit: 'IDN Times Jatim',
  },
  {
    id: 'pinus-kabut-2024',
    src: '/images/genilangit/genilangit-pinus-kabut-2024.jpg',
    alt: 'Suasana kabut pagi menyelimuti deretan pohon pinus tinggi di Taman Wisata Genilangit',
    title: 'Hutan Pinus Berkabut Lereng Lawu',
    location: 'Taman Wisata Genilangit, Poncol',
    capturedLabel: 'Feb 2024',
    year: 2024,
    width: 1200,
    height: 800,
    credit: 'Kompas.com',
  },
  {
    id: 'senja-lawu-2025',
    src: '/images/genilangit/genilangit-senja-lawu-2025.jpg',
    alt: 'Siluet Gunung Lawu dan bukit hijau saat senja dari Puncak Gunung Kendil kawasan wisata Genilangit',
    title: 'Panorama Senja Menghadap Gunung Lawu',
    location: 'Puncak Gunung Kendil, Genilangit',
    capturedLabel: 'Jun 2025',
    year: 2025,
    width: 1200,
    height: 776,
    credit: 'IDN Times Jatim',
  },
  {
    id: 'gerbang-2024',
    src: '/images/genilangit/genilangit-gerbang-2024.jpg',
    alt: 'Spot foto tulisan Genilangit dengan dinding batu taman berundak dan pepohonan pinus',
    title: 'Plaza & Air Terjun Mini Genilangit',
    location: 'Taman Wisata Genilangit, Poncol',
    capturedLabel: 'Apr 2024',
    year: 2024,
    width: 1000,
    height: 563,
    credit: 'IDN Times Jatim',
  },
  {
    id: 'awan-kendil-2025',
    src: '/images/genilangit/genilangit-awan-kendil-2025.jpg',
    alt: 'Hamparan lautan awan pagi yang terlihat dari Puncak Gunung Kendil di Desa Genilangit',
    title: 'Samudera Awan Puncak Gunung Kendil',
    location: 'Kawasan Wisata Genilangit (1.625 mdpl)',
    capturedLabel: 'Jul 2025',
    year: 2025,
    width: 1200,
    height: 800,
    credit: 'Kompas.com',
  },
  {
    id: 'kolam-pinus-2024',
    src: '/images/genilangit/genilangit-kolam-pinus-2024.jpg',
    alt: 'Area kolam rekreasi dan taman terbuka yang dikelilingi pohon pinus di Taman Wisata Genilangit',
    title: 'Area Rekreasi & Kolam Taman Genilangit',
    location: 'Taman Wisata Genilangit, Magetan',
    capturedLabel: 'Jun 2024',
    year: 2024,
    width: 1200,
    height: 675,
    credit: 'Jatim TIMES',
  },
];
