# Panduan Deploy ke Hostinger hPanel (PHP + MySQL)

Aplikasi ini sudah disiapkan agar dapat berjalan penuh di **Hostinger Shared / Web Hosting (PHP 8.1+ & MySQL)** tanpa memerlukan server Node.js.

## 1. Build Frontend Produksi di Komputer Lokal
Jalankan perintah berikut di folder proyek:

```bash
npm install
npm run lint
npm run build
```

Hasil build siap upload berada di folder `dist/`.

## 2. Siapkan Database MySQL di hPanel
1. Login ke **Hostinger hPanel** → **Databases** → **Management**.
2. Buat database MySQL baru (contoh: `u123456789_pengaduan`) beserta user MySQL (contoh: `u123456789_admin`) dan catat password-nya.
3. Buka **phpMyAdmin** pada database tersebut, lalu **Import** file:
   `app/database/pengaduan_smkn6_hpanel.sql`
   *(File ini khusus tanpa `CREATE DATABASE`/`USE` agar tidak terkena error `#1044 Access denied` di hPanel).*

## 3. Upload File ke File Manager hPanel
Susunan folder di domain Hostinger (`domains/domainanda.com/`):

```text
domains/domainanda.com/
├── app/                         <-- Salin folder `app/` dari root proyek ke sini (1 level di atas public_html)
│   └── Services/
│       └── WebPushService.php
└── public_html/                 <-- Upload SELURUH ISI folder `dist/` ke dalam public_html/
    ├── .htaccess
    ├── index.html
    ├── manifest.webmanifest
    ├── service-worker.js
    ├── assets/
    └── api/
        ├── _bootstrap.php
        ├── config.example.php
        ├── config.php           <-- Buat dari config.example.php (lihat langkah 4)
        ├── pengaduan.php
        ├── router.php
        └── subscribe.php
```

> Pastikan file `.htaccess` ikut ter-upload di `public_html/.htaccess` (aktifkan opsi *Show Hidden Files* di File Manager bila perlu).

## 4. Konfigurasi Koneksi Database & API Key
1. Di `public_html/api/`, salin `config.example.php` menjadi `config.php`.
2. Isi kredensial MySQL dari hPanel:
   ```php
   return [
       'DB_HOST' => '127.0.0.1',
       'DB_PORT' => '3306',
       'DB_NAME' => 'u123456789_pengaduan',
       'DB_USER' => 'u123456789_admin',
       'DB_PASS' => 'PASSWORD_MYSQL_ANDA',
       'GEMINI_API_KEY' => 'OPSIONAL_API_KEY_GEMINI',
       'VAPID_PUBLIC_KEY' => '',
       'VAPID_PRIVATE_KEY' => '',
   ];
   ```
3. File `config.php`, `_bootstrap.php`, dan `.env` otomatis diblokir akses HTTP-nya oleh `.htaccess`.

## 5. Membuat Akun Administrator Pertama
Jika database baru kosong (belum di-migrasi dari lokal), buat hash bcrypt dari password Anda di komputer lokal menggunakan PHP:

```bash
php -r "echo password_hash('PasswordAdminKuat123!', PASSWORD_BCRYPT, ['cost' => 12]) . PHP_EOL;"
```

Lalu jalankan query SQL ini di **phpMyAdmin**:

```sql
INSERT INTO `users` (`username`, `password_hash`, `nama_lengkap`, `role`, `bidang`, `is_active`)
VALUES ('admin', 'HASIL_HASH_BCRYPT_DI_ATAS', 'Administrator SMKN 6 Jember', 'admin', 'Semua', 1);
```

Setelah login sebagai Administrator melalui menu **Masuk Petugas**, Anda dapat menambahkan akun **Petugas** secara satuan maupun massal via **Unggah Data Petugas (CSV)** di menu **Manajemen Pengguna**.

## 6. Verifikasi Setelah Deploy
- Pastikan SSL aktif di hPanel sehingga situs terbuka lewat `https://`.
- Cek `https://domainanda.com/api/health` → harus merespons JSON `{"status":"ok",...}`.
- Cek `https://domainanda.com/api/auth/me` → harus merespons `200` JSON `{"user":null}`.
- Cek `https://domainanda.com/api/config.php` → harus merespons `403 Forbidden`.
- Pastikan folder `public_html/assets/uploads/` memiliki izin tulis (`755`) untuk lampiran foto pengaduan.
