# Pembersihan data demo

Perubahan yang diterapkan:
- Menghapus pemuatan dan penyimpanan data pengaduan/notifikasi dari LocalStorage agar data lama tidak tercampur dengan data database.
- Menghapus nomor tiket contoh yang otomatis terisi pada halaman pelacakan.
- Mengubah pengiriman formulir agar tersimpan melalui `dist/api/pengaduan.php` dan menggunakan nomor tiket yang dibuat server/database.
- Menambahkan penyimpanan tanggal kejadian ke kolom database `tanggal_kejadian`.
- Menghapus tanggal simulasi pada perhitungan SLA; dashboard menggunakan waktu saat ini.
- Menyesuaikan nama/deskripsi kategori dengan seed kategori pada SQL.
- Mengosongkan kontak/alamat default yang sebelumnya berupa nilai contoh.

Catatan:
- Data operasional dashboard, perubahan status, tanggapan, dan riwayat belum seluruhnya terhubung ke endpoint database pada versi ini. Karena itu dashboard tidak akan menampilkan data dummy; integrasi CRUD database untuk modul-modul tersebut perlu dilanjutkan.
- Setelah perubahan frontend, jalankan `npm install` lalu `npm run build` pada lingkungan proyek sebelum deploy agar folder `dist/assets` diperbarui.
