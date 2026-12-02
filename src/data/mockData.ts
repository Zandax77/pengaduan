import { KategoriItem, PengaduanItem, InAppNotification, SchoolBranding } from '../types/pengaduan';

export const DEFAULT_BRANDING: SchoolBranding = {
  namaSekolah: 'SMK Negeri 6 Jember',
  namaSingkat: 'SMKN 6 JEMBER',
  slogan: 'Portal Pengaduan & Layanan Aspirasi Terpadu',
  namaKepalaSekolah: '',
  logoUrl: '/logo.png',
  alamat: '',
  kontakTelepon: '',
  email: '',
  primaryColor: '#1e3a8a'
};

export const KATEGORI_LIST: KategoriItem[] = [
  {
    id: 1,
    nama: 'Fasilitas & Sarana Prasarana',
    bidang: 'Sarpras',
    deskripsi: 'Kerusakan meja, kursi, proyektor, AC, toilet, lab komputer, dan fasilitas fisik sekolah.',
    slaHari: 2,
    icon: 'wrench'
  },
  {
    id: 2,
    nama: 'Kedisiplinan & Bimbingan Siswa',
    bidang: 'BK',
    deskripsi: 'Konseling masalah pribadi, perundungan (bullying), ketidakhadiran, motivasi belajar.',
    slaHari: 2,
    icon: 'heart-handshake'
  },
  {
    id: 3,
    nama: 'Kegiatan Siswa & Ekstrakurikuler',
    bidang: 'Kesiswaan',
    deskripsi: 'Organisasi OSIS, tata tertib siswa, lomba, kegiatan ekskul, ketertiban sekolah.',
    slaHari: 3,
    icon: 'users'
  },
  {
    id: 4,
    nama: 'Proses Belajar & Kurikulum',
    bidang: 'Kurikulum',
    deskripsi: 'Jadwal pelajaran, ujian, PKL (Praktik Kerja Lapangan), guru pengajar, materi ajar.',
    slaHari: 3,
    icon: 'book-open'
  },
  {
    id: 5,
    nama: 'Pelayanan Administrasi & SPP',
    bidang: 'Tata Usaha',
    deskripsi: 'Surat keterangan, legalisir ijazah, administrasi keuangan sekolah, kartu pelajar.',
    slaHari: 2,
    icon: 'file-text'
  },
  {
    id: 6,
    nama: 'Hubungan Masyarakat & Kerjasama Industri',
    bidang: 'Humas',
    deskripsi: 'Mitra DUDI, kunjungan industri, komunikasi dengan orang tua wali, keterbukaan informasi.',
    slaHari: 3,
    icon: 'globe'
  }
];

export const INITIAL_PENGADUAN: PengaduanItem[] = [];
