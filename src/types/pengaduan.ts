export type StatusPengaduan = 'menunggu' | 'diverifikasi' | 'diproses' | 'selesai' | 'ditolak';

export type TingkatUrgensi = 'rendah' | 'sedang' | 'tinggi';

export type SifatLaporan = 'publik' | 'rahasia' | 'anonim';

export type PeranPelapor = 'siswa' | 'wali_murid' | 'guru_karyawan' | 'masyarakat';

export type BidangSekolah = 'Sarpras' | 'Kesiswaan' | 'Kurikulum' | 'Humas' | 'BK' | 'Tata Usaha';

export type UserRole = 'pelapor' | 'petugas' | 'admin' | 'kepala_sekolah';

export interface SchoolBranding {
  namaSekolah: string;
  namaSingkat: string;
  slogan: string;
  namaKepalaSekolah?: string;
  logoUrl: string;
  alamat: string;
  kontakTelepon: string;
  email: string;
  primaryColor?: string;
}

export interface KategoriItem {
  id: number;
  nama: string;
  bidang: BidangSekolah;
  deskripsi: string;
  slaHari: number;
  icon: string;
}

export interface TanggapanItem {
  id: string;
  pengirimNama: string;
  role: string;
  pesan: string;
  lampiran?: string;
  isInternal?: boolean;
  tanggal: string;
}

export interface RiwayatStatusItem {
  id: string;
  statusLama?: StatusPengaduan;
  statusBaru: StatusPengaduan;
  catatan: string;
  diubahOleh: string;
  tanggal: string;
}

export interface PengaduanItem {
  id: string;
  nomorTiket: string;
  judul: string;
  kategoriId: number;
  kategoriNama: string;
  bidang: BidangSekolah;
  isiPengaduan: string;
  lokasiKejadian: string;
  tanggalKejadian: string;
  tingkatUrgensi: TingkatUrgensi;
  sifatLaporan: SifatLaporan;
  peranPelapor: PeranPelapor;
  namaPelapor?: string;
  kontakPelapor?: string;
  buktiFoto?: string;
  status: StatusPengaduan;
  petugasNama?: string;
  tindakanPetugas?: string;
  createdAt: string;
  updatedAt: string;
  tanggalSelesai?: string;
  tanggapanList: TanggapanItem[];
  riwayatList: RiwayatStatusItem[];
}

export interface UserSession {
  id: number;
  username: string;
  namaLengkap: string;
  role: UserRole;
  bidang?: BidangSekolah | 'Semua';
}

export interface InAppNotification {
  id: string;
  title: string;
  body: string;
  timestamp: string;
  unread: boolean;
  ticketNumber?: string;
}

export interface VisitorDailyStat {
  date: string;
  uniqueVisitors: number;
  totalHits: number;
}

export interface VisitorStats {
  todayUnique: number;
  todayHits: number;
  last7DaysUnique: number;
  monthUnique: number;
  totalUnique: number;
  totalHits: number;
  pwaVisitors: number;
  devices: {
    mobile: number;
    tablet: number;
    desktop: number;
  };
  dailyTrend: VisitorDailyStat[];
}
