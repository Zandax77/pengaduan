import dotenv from 'dotenv';
import mysql from 'mysql2/promise';
import bcrypt from 'bcryptjs';
dotenv.config();
const username = (process.env.ADMIN_USERNAME || '').trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD || '';
const nama = (process.env.ADMIN_NAME || 'Administrator Portal SMKN 6 Jember').trim();
if (!/^[a-z0-9._-]{3,50}$/.test(username) || password.length < 10) {
  console.error('Isi ADMIN_USERNAME (3-50 karakter) dan ADMIN_PASSWORD (minimal 10 karakter) pada .env sebelum menjalankan npm run create-admin.');
  process.exit(1);
}
const db = await mysql.createConnection({ host: process.env.DB_HOST || '127.0.0.1', port: Number(process.env.DB_PORT || 3306), database: process.env.DB_NAME || 'pengaduan_smkn6', user: process.env.DB_USER || 'root', password: process.env.DB_PASS || '', charset: 'utf8mb4' });
try {
  const [rows]: any = await db.execute('SELECT id FROM users WHERE role = ? LIMIT 1', ['admin']);
  if (rows.length) throw new Error('Akun administrator sudah ada. Buat akun tambahan melalui menu Manajemen Pengguna di aplikasi.');
  const hash = await bcrypt.hash(password, 12);
  await db.execute('INSERT INTO users (username, password_hash, nama_lengkap, role, bidang, is_active) VALUES (?, ?, ?, \'admin\', \'Semua\', 1)', [username, hash, nama]);
  console.log(`Administrator ${username} berhasil dibuat. Simpan password dengan aman dan hapus nilainya dari .env.`);
} finally { await db.end(); }
