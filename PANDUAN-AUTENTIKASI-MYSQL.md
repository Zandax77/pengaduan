# Panduan Autentikasi MySQL Portal Pengaduan SMKN 6 JEMBER

## Persiapan
1. Pastikan MySQL/MariaDB aktif.
2. Import `app/database/pengaduan_smkn6.sql` melalui phpMyAdmin.
3. Salin `.env.example` menjadi `.env`.
4. Atur koneksi database dan buat session secret:
   - macOS/Linux: `openssl rand -hex 32`
   - Windows PowerShell: `[Convert]::ToHexString([Security.Cryptography.RandomNumberGenerator]::GetBytes(32))`
5. Isi `SESSION_SECRET` dengan hasil acak tersebut.
6. Isi `ADMIN_USERNAME`, `ADMIN_PASSWORD` (minimal 10 karakter), dan `ADMIN_NAME`.

## Membuat Administrator pertama
```bash
npm install
npm run create-admin
```
Setelah berhasil, hapus nilai `ADMIN_PASSWORD` dari `.env`. Jangan bagikan atau mengirim password melalui grup publik.

## Menjalankan aplikasi
```bash
npm run dev
```
Buka `http://localhost:3000`, pilih **Masuk Petugas**, lalu login dengan akun Administrator yang dibuat.

## Membuat akun Petugas / Kepala Sekolah
1. Buka menu profil Administrator.
2. Pilih **Manajemen Pengguna**.
3. Isi nama, username, password sementara, dan peran.
4. Jika perannya Petugas, pilih satu bidang yang sesuai.
5. Klik **Buat Akun**.
6. Sampaikan kredensial kepada pemilik akun secara pribadi dan minta mengganti password setelah login (fitur ubah password mandiri belum disediakan di versi ini; admin dapat mereset password melalui endpoint pengelolaan akun).

## Pembatasan bidang
- Petugas melihat dashboard dan pelacakan internal hanya untuk bidang yang ditetapkan di akunnya.
- Perubahan status dari dashboard juga diperiksa terhadap bidang petugas.
- Administrator dan Kepala Sekolah memiliki bidang `Semua`.
- Endpoint pengelolaan akun memeriksa role Administrator di server.

## Catatan penting sebelum dipakai secara operasional
Autentikasi, hash password, sesi login, dan akun pengguna menggunakan MySQL. Namun, modul laporan/pengaduan React pada source awal masih memakai localStorage/data contoh. Filter bidang pada layar dashboard karena itu masih merupakan filter sisi antarmuka, bukan batas keamanan penuh untuk data pengaduan yang disimpan di browser. Agar multi-perangkat dan kerahasiaan data benar-benar terjamin, tahap berikutnya adalah memindahkan seluruh baca/tulis pengaduan, tanggapan, dan riwayat status ke API MySQL dengan pemeriksaan role/bidang pada setiap endpoint. Jangan menganggap localStorage sebagai database bersama atau tempat penyimpanan data sensitif produksi.
