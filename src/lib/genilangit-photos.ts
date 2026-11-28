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
 * Curated pure-scenery landscape photographs (no people, no watermarks)
 * of Wisata Alam Genilangit and surrounding highland slopes (Poncol, Magetan),
 * sourced from 2024-2025 documentation and served from public/images/genilangit/.
 */
export const GENILANGIT_SCENIC_PHOTOS: readonly GenilangitScenicPhoto[] = [
  {
    id: 'plaza-hutan-2025',
    src: '/images/genilangit/genilangit-plaza-hutan-2025.webp',
    alt: 'Landmark tulisan Genilangit di depan dinding batu air terjun mini yang dikelilingi pepohonan pinus tinggi tanpa pengunjung',
    title: 'Plaza Landmark Taman Wisata Genilangit',
    location: 'Desa Genilangit, Kec. Poncol, Magetan',
    capturedLabel: 'Apr 2025',
    year: 2025,
    width: 1200,
    height: 659,
    credit: 'Liputan7 / Promedia',
  },
  {
    id: 'jembatan-lembah-2024',
    src: '/images/genilangit/genilangit-jembatan-lembah-2024.jpg',
    alt: 'Jembatan kayu anjungan pandang menghadap bentang pegunungan hijau dan hutan lereng Gunung Lawu dari Genilangit',
    title: 'Anjungan Kayu & Panorama Lembah Hijau',
    location: 'Taman Wisata Genilangit, Poncol',
    capturedLabel: 'Mei 2024',
    year: 2024,
    width: 1200,
    height: 675,
    credit: 'Pikiran Rakyat',
  },
  {
    id: 'pinus-kabut-2024',
    src: '/images/genilangit/genilangit-pinus-kabut-2024.jpg',
    alt: 'Suasana kabut pagi menyelimuti deretan pohon pinus tinggi dan gazebo di Taman Wisata Genilangit',
    title: 'Hutan Pinus Berkabut Lereng Lawu',
    location: 'Taman Wisata Genilangit, Poncol',
    capturedLabel: 'Feb 2024',
    year: 2024,
    width: 1200,
    height: 800,
    credit: 'Kompas.com',
  },
  {
    id: 'lembah-wonomulyo-2025',
    src: '/images/genilangit/genilangit-lembah-wonomulyo-2025.webp',
    alt: 'Pemandangan lereng bukit hijau dan awan tipis di kawasan dataran tinggi Dusun Wonomulyo, Desa Genilangit',
    title: 'Panorama Perbukitan Highland Wonomulyo',
    location: 'Dusun Wonomulyo, Desa Genilangit',
    capturedLabel: 'Mei 2025',
    year: 2025,
    width: 1200,
    height: 686,
    credit: 'Konteks / Promedia',
  },
  {
    id: 'jalur-pinus-2024',
    src: '/images/genilangit/genilangit-jalur-pinus-2024.jpg',
    alt: 'Jalur jalan kaki taman di bawah tegakan pohon pinus rindang lengkap dengan bangku taman kosong di Genilangit',
    title: 'Jalur Teduh Hutan Pinus Genilangit',
    location: 'Taman Wisata Genilangit, Magetan',
    capturedLabel: 'Mar 2024',
    year: 2024,
    width: 1280,
    height: 719,
    credit: 'Pikiran Rakyat',
  },
  {
    id: 'senja-pegunungan-2024',
    src: '/images/genilangit/genilangit-senja-pegunungan-2024.jpg',
    alt: 'Panorama senja berwarna jingga di balik siluet puncak gunung dan ladang terasering Desa Genilangit',
    title: 'Senja & Cahaya Lembah Genilangit',
    location: 'Lereng Gunung Lawu, Desa Genilangit',
    capturedLabel: 'Sep 2024',
    year: 2024,
    width: 1200,
    height: 675,
    credit: 'Pikiran Rakyat',
  },
];
