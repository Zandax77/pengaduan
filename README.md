# Portal Pengaduan SMKN 6 JEMBER

## Kebutuhan
- Node.js 20+ (disarankan)
- MySQL 8+ atau MariaDB 10.4+

## Instalasi lokal
1. Buat database dan tabel:
   - Buka phpMyAdmin.
   - Import `app/database/pengaduan_smkn6.sql`.
2. Salin `.env.example` menjadi `.env`, lalu isi `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASS`, dan `SESSION_SECRET` (gunakan string acak minimal 32 karakter).
3. Isi `ADMIN_USERNAME`, `ADMIN_PASSWORD` (minimal 10 karakter), dan `ADMIN_NAME` untuk akun administrator pertama.
4. Pasang dependensi: `npm install`.
5. Buat administrator pertama: `npm run create-admin`.
6. Hapus nilai `ADMIN_PASSWORD` dari `.env` setelah akun berhasil dibuat.
7. Jalankan aplikasi: `npm run dev`.

Buka `http://localhost:3000`.

## Login dan hak akses
- Login dilakukan melalui server dengan tabel `users`; tidak ada akun demo atau password bawaan.
- Administrator adalah satu-satunya role yang dapat membuka menu **Manajemen Pengguna** dan membuat akun.
- Akun Petugas wajib ditetapkan ke satu bidang: Sarpras, Kesiswaan, Kurikulum, Humas, BK, atau Tata Usaha.
- Kepala Sekolah dan Administrator memiliki bidang `Semua`.
- Password di-hash menggunakan bcrypt (cost 12). Session disimpan di MySQL pada tabel `user_sessions` dan cookie bersifat HttpOnly, SameSite=Lax.
- Administrator dapat menonaktifkan/mengaktifkan akun dari menu Manajemen Pengguna.

## Pengaturan produksi
- Gunakan HTTPS.
- Set `NODE_ENV=production`.
- Ganti `SESSION_SECRET` dengan secret acak kuat dan jangan unggah `.env` ke repositori.
- Gunakan akun MySQL khusus aplikasi dengan hak akses minimum, bukan root.
- Backup database secara berkala.
- Jalankan server di belakang reverse proxy HTTPS dan batasi akses jaringan ke MySQL.

## Catatan integrasi data
Modul autentikasi dan manajemen akun sudah menggunakan MySQL. Pada versi sumber aplikasi ini, daftar pengaduan dan notifikasi pada antarmuka React masih menggunakan penyimpanan lokal browser (localStorage) / data awal. Karena itu, filter bidang pada dashboard frontend merupakan pembatasan tampilan; untuk produksi multi-perangkat, data pengaduan perlu dimigrasikan dan seluruh operasi baca/ubah pengaduan harus melalui API MySQL yang menerapkan pemeriksaan role dan bidang di server. Jangan gunakan penyimpanan lokal sebagai basis data bersama.

## Perintah
- `npm run dev` — server Express + Vite.
- `npm run build` — build frontend.
- `npm run lint` — pemeriksaan TypeScript.
- `npm run create-admin` — membuat administrator pertama (hanya jika belum ada akun admin).
