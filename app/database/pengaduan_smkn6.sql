-- ==============================================================
-- DATABASE SCHEMA: PORTAL PENGADUAN SEKOLAH SMKN 6 JEMBER
-- Engine: MySQL 8.0+ / MariaDB 10.4+
-- Dukungan: PWA Push Subscriptions, Pelacakan Tiket, & Hak Akses
-- ==============================================================

CREATE DATABASE IF NOT EXISTS `pengaduan_smkn6` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `pengaduan_smkn6`;

-- 1. Tabel Pengguna (Admin, Petugas, Kepala Sekolah)
CREATE TABLE IF NOT EXISTS `users` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `username` VARCHAR(50) NOT NULL UNIQUE,
  `password_hash` VARCHAR(255) NOT NULL,
  `nama_lengkap` VARCHAR(100) NOT NULL,
  `role` ENUM('admin', 'petugas', 'kepala_sekolah') NOT NULL DEFAULT 'petugas',
  `bidang` ENUM('Semua', 'Sarpras', 'Kesiswaan', 'Kurikulum', 'Humas', 'BK', 'Tata Usaha') NOT NULL DEFAULT 'Sarpras',
  `email` VARCHAR(100) NULL,
  `telepon` VARCHAR(20) NULL,
  `is_active` TINYINT(1) DEFAULT 1,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 2. Tabel Kategori Pengaduan
CREATE TABLE IF NOT EXISTS `kategori` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `nama_kategori` VARCHAR(100) NOT NULL,
  `bidang_tanggung_jawab` ENUM('Sarpras', 'Kesiswaan', 'Kurikulum', 'Humas', 'BK', 'Tata Usaha') NOT NULL,
  `deskripsi` TEXT NULL,
  `sla_hari` INT DEFAULT 3,
  `is_active` TINYINT(1) DEFAULT 1,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 3. Tabel Utama Pengaduan
CREATE TABLE IF NOT EXISTS `pengaduan` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `nomor_tiket` VARCHAR(30) NOT NULL UNIQUE,
  `judul` VARCHAR(200) NOT NULL,
  `kategori_id` INT NOT NULL,
  `isi_pengaduan` TEXT NOT NULL,
  `lokasi_kejadian` VARCHAR(150) NULL,
  `tanggal_kejadian` DATE NULL,
  `tingkat_urgensi` ENUM('rendah', 'sedang', 'tinggi') DEFAULT 'sedang',
  `sifat_laporan` ENUM('publik', 'rahasia', 'anonim') DEFAULT 'rahasia',
  `nama_pelapor` VARCHAR(100) NULL,
  `kontak_pelapor` VARCHAR(100) NULL,
  `peran_pelapor` ENUM('siswa', 'wali_murid', 'guru_karyawan', 'masyarakat') DEFAULT 'siswa',
  `bukti_foto` VARCHAR(255) NULL,
  `status` ENUM('menunggu', 'diverifikasi', 'diproses', 'selesai', 'ditolak') DEFAULT 'menunggu',
  `petugas_id` INT NULL,
  `tindakan_petugas` TEXT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `tanggal_selesai` DATETIME NULL,
  FOREIGN KEY (`kategori_id`) REFERENCES `kategori`(`id`) ON DELETE RESTRICT,
  FOREIGN KEY (`petugas_id`) REFERENCES `users`(`id`) ON DELETE SET NULL,
  INDEX `idx_nomor_tiket` (`nomor_tiket`),
  INDEX `idx_status` (`status`),
  INDEX `idx_created_at` (`created_at`)
) ENGINE=InnoDB;

-- 4. Tabel Tanggapan & Diskusi Pengaduan
CREATE TABLE IF NOT EXISTS `tanggapan` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `pengaduan_id` INT NOT NULL,
  `user_id` INT NULL, -- NULL jika tanggapan dari pelapor terverifikasi
  `pengirim_nama` VARCHAR(100) NOT NULL,
  `pesan` TEXT NOT NULL,
  `lampiran` VARCHAR(255) NULL,
  `is_internal_only` TINYINT(1) DEFAULT 0, -- Catatan internal petugas tidak tampak oleh pelapor
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (`pengaduan_id`) REFERENCES `pengaduan`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 5. Tabel Riwayat Status (Audit Trail)
CREATE TABLE IF NOT EXISTS `riwayat_status` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `pengaduan_id` INT NOT NULL,
  `status_lama` VARCHAR(30) NULL,
  `status_baru` VARCHAR(30) NOT NULL,
  `catatan` TEXT NULL,
  `diubah_oleh` VARCHAR(100) NOT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (`pengaduan_id`) REFERENCES `pengaduan`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 6. Tabel Langganan PWA Web Push
CREATE TABLE IF NOT EXISTS `push_subscriptions` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `endpoint` TEXT NOT NULL,
  `public_key` VARCHAR(255) NOT NULL,
  `auth_token` VARCHAR(255) NOT NULL,
  `user_id` INT NULL, -- Terhubung ke petugas jika petugas yang mengaktifkan
  `tracking_code` VARCHAR(30) NULL, -- Terhubung ke nomor tiket jika pelapor yang mengaktifkan
  `device_info` VARCHAR(150) NULL, -- 'Android Chrome', 'iOS Safari', dsb.
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_tracking` (`tracking_code`),
  INDEX `idx_user` (`user_id`)
) ENGINE=InnoDB;

-- 7. Tabel Notifikasi Internal (Dalam Aplikasi)
CREATE TABLE IF NOT EXISTS `notifikasi_internal` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `user_id` INT NOT NULL,
  `judul` VARCHAR(150) NOT NULL,
  `pesan` TEXT NOT NULL,
  `tautan` VARCHAR(255) NULL,
  `is_read` TINYINT(1) DEFAULT 0,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 8. Tabel Statistik Pengunjung Aplikasi
CREATE TABLE IF NOT EXISTS `visitor_logs` (
  `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
  `visitor_token` VARCHAR(64) NOT NULL,
  `visit_date` DATE NOT NULL,
  `last_page` VARCHAR(30) NOT NULL DEFAULT 'form',
  `device_type` ENUM('mobile', 'tablet', 'desktop') NOT NULL DEFAULT 'desktop',
  `is_pwa` TINYINT(1) NOT NULL DEFAULT 0,
  `hit_count` INT NOT NULL DEFAULT 1,
  `first_seen_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `last_seen_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY `uniq_visitor_day` (`visitor_token`, `visit_date`),
  INDEX `idx_visit_date` (`visit_date`)
) ENGINE=InnoDB;

-- ==============================================================
-- DATA AWAL (SEED DATA DEFAULT)
-- ==============================================================

-- Kategori Default Sekolah
INSERT INTO `kategori` (`id`, `nama_kategori`, `bidang_tanggung_jawab`, `deskripsi`, `sla_hari`) VALUES
(1, 'Fasilitas & Sarana Prasarana', 'Sarpras', 'Kerusakan meja, kursi, proyektor, AC, toilet, lab komputer, dan fasilitas fisik sekolah.', 2),
(2, 'Kedisiplinan & Bimbingan Siswa', 'BK', 'Konseling masalah pribadi, perundungan (bullying), ketidakhadiran, motivasi belajar.', 2),
(3, 'Kegiatan Siswa & Ekstrakurikuler', 'Kesiswaan', 'Organisasi OSIS, tata tertib siswa, lomba, kegiatan ekskul, ketertiban sekolah.', 3),
(4, 'Proses Belajar & Kurikulum', 'Kurikulum', 'Jadwal pelajaran, ujian, PKL (Praktik Kerja Lapangan), guru pengajar, materi ajar.', 3),
(5, 'Pelayanan Administrasi & SPP', 'Tata Usaha', 'Surat keterangan, legalisir ijazah, administrasi keuangan sekolah, kartu pelajar.', 2),
(6, 'Hubungan Masyarakat & Kerjasama Industri', 'Humas', 'Mitra DUDI, kunjungan industri, komunikasi dengan orang tua wali, keterbukaan informasi.', 3);

-- Tidak ada akun contoh dengan password tetap.
-- Buat akun administrator pertama melalui scripts/create-admin.ts setelah konfigurasi .env.
-- Akun Petugas dan Kepala Sekolah dibuat dari menu Manajemen Pengguna oleh Administrator.
