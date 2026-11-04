import { KategoriItem, PengaduanItem, InAppNotification, SchoolBranding } from '../types/pengaduan';

export const DEFAULT_BRANDING: SchoolBranding = {
  namaSekolah: 'SMK Negeri 6 Jember',
  namaSingkat: 'SMKN 6 JEMBER',
  slogan: 'Portal Pengaduan & Layanan Aspirasi Terpadu',
  logoUrl: '/icon.svg',
  alamat: 'Jl. PB Sudirman No. 110, Jember, Jawa Timur',
  kontakTelepon: '(0331) 487535 / 0812-3456-7890',
  email: 'pengaduan@smkn6jember.sch.id',
  primaryColor: '#1e3a8a'
};

export const KATEGORI_LIST: KategoriItem[] = [
  {
    id: 1,
    nama: 'Fasilitas & Sarana Prasarana',
    bidang: 'Sarpras',
    deskripsi: 'Kerusakan meja, kursi, proyektor, AC, toilet, lab komputer, kelistrikan, dan fasilitas fisik sekolah.',
    slaHari: 2,
    icon: 'wrench'
  },
  {
    id: 2,
    nama: 'Kedisiplinan & Bimbingan Siswa',
    bidang: 'BK',
    deskripsi: 'Layanan bimbingan pribadi, konseling perundungan (bullying), ketidakhadiran, motivasi & masalah psikososial.',
    slaHari: 2,
    icon: 'heart-handshake'
  },
  {
    id: 3,
    nama: 'Kegiatan Siswa & Ekstrakurikuler',
    bidang: 'Kesiswaan',
    deskripsi: 'Organisasi OSIS, penertiban tata tertib, lomba kejuruan, kepramukaan, keamanan gerbang dan parkir.',
    slaHari: 3,
    icon: 'users'
  },
  {
    id: 4,
    nama: 'Proses Belajar & Kurikulum',
    bidang: 'Kurikulum',
    deskripsi: 'Jadwal pembelajaran produktif, ujian kompetensi keahlian, penempatan PKL/Magang Industri, guru mapel.',
    slaHari: 3,
    icon: 'book-open'
  },
  {
    id: 5,
    nama: 'Pelayanan Administrasi & Tata Usaha',
    bidang: 'Tata Usaha',
    deskripsi: 'Legalisir ijazah, surat keterangan siswa aktif, perbaikan data dapodik/NISN, kartu pelajar, keuangan.',
    slaHari: 2,
    icon: 'file-text'
  },
  {
    id: 6,
    nama: 'Hubungan Masyarakat & Kemitraan',
    bidang: 'Humas',
    deskripsi: 'Kerjasama DUDI (Dunia Usaha & Dunia Industri), kunjungan industri, komunikasi wali murid, aduan warga sekitar.',
    slaHari: 3,
    icon: 'globe'
  }
];



export const INITIAL_PENGADUAN: PengaduanItem[] = [
  {
    id: 'aduan-1',
    nomorTiket: 'SMKN6-2026-F982',
    judul: 'Proyektor & Kabel VGA Lab RPL 2 Rusak / Layar Berkedip',
    kategoriId: 1,
    kategoriNama: 'Fasilitas & Sarana Prasarana',
    bidang: 'Sarpras',
    isiPengaduan: 'Saat pembelajaran Produktif Pemrograman Web di Lab RPL 2, proyektor plafon sering mati mendadak dan warna tampilan berkedip hijau. Praktikum siswa XII RPL terganggu karena tidak dapat melihat demonstrasi guru.',
    lokasiKejadian: 'Gedung B Lantai 2, Ruang Lab RPL 2',
    tanggalKejadian: '2026-10-31',
    tingkatUrgensi: 'tinggi',
    sifatLaporan: 'rahasia',
    peranPelapor: 'siswa',
    namaPelapor: 'Muhammad Ilham (XII RPL 1)',
    kontakPelapor: '081234567890',
    buktiFoto: 'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&w=600&q=80',
    status: 'diproses',
    petugasNama: 'Bambang Sudarsono, S.T.',
    tindakanPetugas: 'Teknisi Sarpras telah melakukan pengecekan kabel inverter proyektor. Sparepart pengganti bohlam dan kabel converter HDMI baru sedang dipasang siang ini.',
    createdAt: '2026-10-31T08:30:00Z',
    updatedAt: '2026-11-01T14:15:00Z',
    tanggapanList: [
      {
        id: 't-1',
        pengirimNama: 'Bambang Sudarsono, S.T. (Sarpras)',
        role: 'Petugas Sarpras',
        pesan: 'Laporan telah kami terima dan diverifikasi. Tim teknisi kelistrikan sekolah sudah menuju lab untuk perbaikan.',
        tanggal: '2026-10-31 10:15'
      },
      {
        id: 't-2',
        pengirimNama: 'Muhammad Ilham',
        role: 'Pelapor',
        pesan: 'Terima kasih banyak Pak Bambang, proyektor cadangan portabel telah kami gunakan sementara.',
        tanggal: '2026-10-31 11:20'
      }
    ],
    riwayatList: [
      {
        id: 'r-1',
        statusBaru: 'menunggu',
        catatan: 'Pengaduan berhasil disubmit via Portal PWA SMKN 6 Jember.',
        diubahOleh: 'Sistem',
        tanggal: '2026-10-31 08:30'
      },
      {
        id: 'r-2',
        statusLama: 'menunggu',
        statusBaru: 'diverifikasi',
        catatan: 'Diverifikasi oleh admin dan didisposisikan ke Bagian Sarana Prasarana.',
        diubahOleh: 'Admin SMKN 6',
        tanggal: '2026-10-31 09:00'
      },
      {
        id: 'r-3',
        statusLama: 'diverifikasi',
        statusBaru: 'diproses',
        catatan: 'Dalam proses pengadaan suku cadang lampu proyektor dan penggantian kabel sambungan.',
        diubahOleh: 'Bambang Sudarsono, S.T.',
        tanggal: '2026-10-31 14:00'
      }
    ]
  },
  {
    id: 'aduan-2',
    nomorTiket: 'SMKN6-2026-C311',
    judul: 'Usulan Penambahan Lampu Penerangan di Area Parkir Belakang',
    kategoriId: 3,
    kategoriNama: 'Kegiatan Siswa & Ekstrakurikuler',
    bidang: 'Kesiswaan',
    isiPengaduan: 'Ketika siswa selesai kegiatan ekstrakurikuler pukul 17.30 WIB, area tempat parkir sepeda motor belakang aula sangat gelap dan rawan. Mohon dipasang minimal 2 titik lampu sorot LED otomatis.',
    lokasiKejadian: 'Parkiran Sepeda Motor Belakang Aula Utama',
    tanggalKejadian: '2026-10-28',
    tingkatUrgensi: 'sedang',
    sifatLaporan: 'publik',
    peranPelapor: 'siswa',
    namaPelapor: 'Ketua Seksi Sarana OSIS',
    kontakPelapor: 'osis@smkn6jember.sch.id',
    buktiFoto: 'https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?auto=format&fit=crop&w=600&q=80',
    status: 'selesai',
    petugasNama: 'Dra. Sri Wahyuni, M.Pd',
    tindakanPetugas: 'Koordinasi Kesiswaan dan Sarpras telah selesai. Dua unit lampu sorot 50W LED telah dipasang di tiang parkir barat dan timur.',
    createdAt: '2026-10-28T16:45:00Z',
    updatedAt: '2026-10-30T10:00:00Z',
    tanggalSelesai: '2026-10-30T10:00:00Z',
    tanggapanList: [
      {
        id: 't-3',
        pengirimNama: 'Dra. Sri Wahyuni, M.Pd',
        role: 'Kesiswaan',
        pesan: 'Lampu LED telah menyala dengan baik sejak kemarin petang. Terima kasih atas kepedulian OSIS terhadap keselamatan siswa.',
        tanggal: '2026-10-30 10:05'
      }
    ],
    riwayatList: [
      {
        id: 'r-4',
        statusBaru: 'menunggu',
        catatan: 'Pengaduan dikirim.',
        diubahOleh: 'Sistem',
        tanggal: '2026-10-28 16:45'
      },
      {
        id: 'r-5',
        statusLama: 'menunggu',
        statusBaru: 'diproses',
        catatan: 'Surat permohonan diteruskan ke bagian pemeliharaan listrik.',
        diubahOleh: 'Kesiswaan SMKN 6',
        tanggal: '2026-10-29 08:30'
      },
      {
        id: 'r-6',
        statusLama: 'diproses',
        statusBaru: 'selesai',
        catatan: 'Pekerjaan selesai diuji coba.',
        diubahOleh: 'Dra. Sri Wahyuni, M.Pd',
        tanggal: '2026-10-30 10:00'
      }
    ]
  },
  {
    id: 'aduan-3',
    nomorTiket: 'SMKN6-2026-A109',
    judul: 'Laporan Insiden Verbal & Perundungan di Luar Gerbang Sekolah',
    kategoriId: 2,
    kategoriNama: 'Kedisiplinan & Bimbingan Siswa',
    bidang: 'BK',
    isiPengaduan: 'Ada beberapa oknum siswa alumni berkumpul di warung seberang gerbang saat jam pulang sekolah dan mengejek siswa kelas X. Mohon ada patroli bimbingan atau teguran dari pihak sekolah.',
    lokasiKejadian: 'Warung Pojok Seberang Gerbang Depan SMKN 6',
    tanggalKejadian: '2026-10-27',
    tingkatUrgensi: 'tinggi',
    sifatLaporan: 'anonim',
    peranPelapor: 'wali_murid',
    status: 'menunggu',
    createdAt: '2026-10-27T13:00:00Z',
    updatedAt: '2026-10-27T13:00:00Z',
    tanggapanList: [],
    riwayatList: [
      {
        id: 'r-7',
        statusBaru: 'menunggu',
        catatan: 'Pengaduan Anonim diterima sistem. Menunggu disposisi Tim Ketertiban & BK.',
        diubahOleh: 'Sistem',
        tanggal: '2026-10-27 13:00'
      }
    ]
  },
  {
    id: 'aduan-4',
    nomorTiket: 'SMKN6-2026-K740',
    judul: 'Kejelasan Jadwal Pembekalan dan Rekap Mitra Magang PKL Periode 2',
    kategoriId: 4,
    kategoriNama: 'Proses Belajar & Kurikulum',
    bidang: 'Kurikulum',
    isiPengaduan: 'Mohon info resmi mengenai tanggal pasti pemberangkatan magang industri bagi jurusan Akuntansi dan Bisnis Daring. Sejumlah siswa belum menerima konfirmasi surat pengantar dari pihak sekolah.',
    lokasiKejadian: 'Ruang Hubin / Kurikulum',
    tanggalKejadian: '2026-10-29',
    tingkatUrgensi: 'sedang',
    sifatLaporan: 'rahasia',
    peranPelapor: 'guru_karyawan',
    namaPelapor: 'Wali Kelas XI AKL 2',
    kontakPelapor: 'guru@smkn6jember.sch.id',
    status: 'diverifikasi',
    createdAt: '2026-10-29T09:10:00Z',
    updatedAt: '2026-10-29T11:00:00Z',
    tanggapanList: [
      {
        id: 't-4',
        pengirimNama: 'Waka Kurikulum & Hubin',
        role: 'Kurikulum',
        pesan: 'Surat edaran pembagian gelombang magang sedang proses tanda tangan Kepala Sekolah dan akan dibagikan via grup WhatsApp wali kelas besok pagi.',
        tanggal: '2026-10-29 11:00'
      }
    ],
    riwayatList: [
      {
        id: 'r-8',
        statusBaru: 'menunggu',
        catatan: 'Laporan masuk.',
        diubahOleh: 'Sistem',
        tanggal: '2026-10-29 09:10'
      },
      {
        id: 'r-9',
        statusLama: 'menunggu',
        statusBaru: 'diverifikasi',
        catatan: 'Diteruskan ke Pokja BKK & Kurikulum.',
        diubahOleh: 'Admin',
        tanggal: '2026-10-29 11:00'
      }
    ]
  }
];

export const INITIAL_NOTIFICATIONS: InAppNotification[] = [
  {
    id: 'notif-1',
    title: 'Pembaruan Tiket SMKN6-2026-F982',
    body: 'Petugas Sarpras telah memperbarui status penanganan menjadi Sedang Diproses.',
    timestamp: '2 jam yang lalu',
    unread: true,
    ticketNumber: 'SMKN6-2026-F982'
  },
  {
    id: 'notif-2',
    title: 'Eskalasi SLA Laporan Tertunda',
    body: 'Perhatian Kepala Sekolah: Ada 1 laporan belum diverifikasi lebih dari 3 hari.',
    timestamp: '5 jam yang lalu',
    unread: true,
    ticketNumber: 'SMKN6-2026-A109'
  },
  {
    id: 'notif-3',
    title: 'Pengaduan Selesai SMKN6-2026-C311',
    body: 'Pengaduan usulan penerangan parkir motor telah dituntaskan oleh Tim Kesiswaan.',
    timestamp: '1 hari yang lalu',
    unread: false,
    ticketNumber: 'SMKN6-2026-C311'
  }
];
