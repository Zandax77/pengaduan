import express, { Request, Response, NextFunction } from 'express';
import { createServer as createHttpServer } from 'http';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import mysql from 'mysql2/promise';
import bcrypt from 'bcryptjs';
import session from 'express-session';
// @ts-ignore
import MySQLStoreFactory from 'express-mysql-session';

dotenv.config();
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const app = express();
const port = Number(process.env.PORT || 3000);
const pool = mysql.createPool({
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT || 3306),
  database: process.env.DB_NAME || 'pengaduan_smkn6',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASS || '',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  charset: 'utf8mb4'
});

app.disable('x-powered-by');
if (process.env.NODE_ENV === 'production') app.set('trust proxy', 1);
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: false }));

const MySQLStore = MySQLStoreFactory(session);
const sessionStore = new MySQLStore({
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT || 3306),
  database: process.env.DB_NAME || 'pengaduan_smkn6',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASS || '',
  clearExpired: true,
  checkExpirationInterval: 15 * 60 * 1000,
  expiration: 8 * 60 * 60 * 1000,
  createDatabaseTable: true,
  schema: { tableName: 'user_sessions' }
});
app.use(session({
  name: 'smkn6.sid',
  secret: process.env.SESSION_SECRET || 'GANTI_DENGAN_SECRET_RANDOM_PANJANG_MINIMAL_32_KARAKTER',
  store: sessionStore,
  resave: false,
  saveUninitialized: false,
  rolling: true,
  cookie: {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 8 * 60 * 60 * 1000
  }
}));

declare module 'express-session' {
  interface SessionData { user?: { id: number; username: string; namaLengkap: string; role: 'admin' | 'petugas' | 'kepala_sekolah'; bidang: string }; }
}

type AuthRequest = Request & { session: Request['session'] };
const publicUser = (u: any) => ({ id: Number(u.id), username: u.username, namaLengkap: u.nama_lengkap, role: u.role, bidang: u.bidang });
async function resolveSessionUser(req: AuthRequest) {
  if (!req.session.user) return null;
  const [rows]: any = await pool.execute('SELECT id, username, nama_lengkap, role, bidang, is_active FROM users WHERE id = ? LIMIT 1', [req.session.user.id]);
  const activeUser = rows[0];
  if (!activeUser || !activeUser.is_active) {
    req.session.destroy(() => undefined);
    return null;
  }
  const user = publicUser(activeUser);
  req.session.user = user;
  return user;
}
async function requireAuth(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const user = await resolveSessionUser(req);
    if (!user) return res.status(401).json({ error: 'Silakan login terlebih dahulu.' });
    next();
  } catch (error) { console.error('Session validation error:', error); res.status(500).json({ error: 'Gagal memvalidasi sesi.' }); }
}
async function requireAdmin(req: AuthRequest, res: Response, next: NextFunction) {
  await requireAuth(req, res, () => {
    if (req.session.user?.role !== 'admin') return res.status(403).json({ error: 'Fitur ini hanya dapat diakses Administrator.' });
    next();
  });
}
function validRole(role: string) { return ['admin', 'petugas', 'kepala_sekolah'].includes(role); }
function validBidang(bidang: string) { return ['Semua', 'Sarpras', 'Kesiswaan', 'Kurikulum', 'Humas', 'BK', 'Tata Usaha'].includes(bidang); }

app.get('/api/health', (_req, res) => res.json({ status: 'ok', service: 'Portal Pengaduan SMKN 6 Jember Backend' }));

// Rate limit sederhana untuk menghambat percobaan password berulang.
const loginAttempts = new Map<string, { count: number; resetAt: number }>();
function loginRateLimit(req: Request, res: Response, next: NextFunction) {
  const key = req.ip || req.socket.remoteAddress || 'unknown';
  const now = Date.now();
  const current = loginAttempts.get(key);
  if (current && current.resetAt > now && current.count >= 10) return res.status(429).json({ error: 'Terlalu banyak percobaan login. Coba kembali dalam 15 menit.' });
  if (!current || current.resetAt <= now) loginAttempts.set(key, { count: 1, resetAt: now + 15 * 60 * 1000 });
  else current.count += 1;
  next();
}

// Login menggunakan password_hash bcrypt dari tabel users.
app.post('/api/auth/login', loginRateLimit, async (req, res) => {
  try {
    const username = String(req.body?.username || '').trim().toLowerCase();
    const password = String(req.body?.password || '');
    if (!username || !password || username.length > 50 || password.length > 200) return res.status(400).json({ error: 'Username dan kata sandi wajib diisi.' });
    const [rows] = await pool.execute<any[]>('SELECT id, username, password_hash, nama_lengkap, role, bidang, is_active FROM users WHERE username = ? LIMIT 1', [username]);
    const user = rows[0];
    if (!user || !user.is_active || !(await bcrypt.compare(password, user.password_hash))) return res.status(401).json({ error: 'Username atau kata sandi tidak valid.' });
    await new Promise<void>((resolve, reject) => req.session.regenerate(err => err ? reject(err) : resolve()));
    loginAttempts.delete(req.ip || req.socket.remoteAddress || 'unknown');
    req.session.user = publicUser(user);
    await new Promise<void>((resolve, reject) => req.session.save(err => err ? reject(err) : resolve()));
    return res.json({ user: req.session.user });
  } catch (error) {
    console.error('Login error:', error);
    return res.status(500).json({ error: 'Terjadi kesalahan saat memproses login.' });
  }
});

app.get('/api/auth/me', async (req: AuthRequest, res) => {
  try {
    const user = await resolveSessionUser(req);
    return res.json({ user });
  } catch (error) {
    console.error('Session check error:', error);
    return res.status(500).json({ error: 'Gagal memeriksa sesi.' });
  }
});
app.post('/api/auth/logout', (req: AuthRequest, res) => {
  req.session.destroy(err => {
    if (err) return res.status(500).json({ error: 'Gagal mengakhiri sesi.' });
    res.clearCookie('smkn6.sid', { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production' });
    return res.json({ success: true });
  });
});

// Hanya administrator yang dapat mengelola akun. Password tidak pernah dikirim ke client.
app.get('/api/admin/users', requireAdmin, async (_req, res) => {
  try {
    const [rows] = await pool.execute<any[]>('SELECT id, username, nama_lengkap, role, bidang, email, telepon, is_active, created_at FROM users ORDER BY nama_lengkap');
    res.json({ users: rows.map((u: any) => ({ ...u, id: Number(u.id), is_active: Boolean(u.is_active) })) });
  } catch (error) { console.error(error); res.status(500).json({ error: 'Gagal mengambil data pengguna.' }); }
});

async function insertUserAccount(input: any) {
  const { username, password, namaLengkap, role, bidang, email, telepon } = input || {};
  const cleanUsername = String(username || '').trim().toLowerCase();
  const cleanName = String(namaLengkap || '').trim();
  const cleanRole = String(role || '').trim();
  const cleanBidang = String(bidang || (cleanRole === 'petugas' ? '' : 'Semua')).trim();
  if (!/^[a-z0-9._-]{3,50}$/.test(cleanUsername)) throw { status: 422, message: 'Username 3–50 karakter: huruf kecil, angka, titik, garis bawah, atau tanda hubung.' };
  if (cleanName.length < 3 || cleanName.length > 100) throw { status: 422, message: 'Nama lengkap wajib diisi (3–100 karakter).' };
  if (String(password || '').length < 10) throw { status: 422, message: 'Kata sandi minimal 10 karakter.' };
  if (!validRole(cleanRole) || !validBidang(cleanBidang)) throw { status: 422, message: 'Peran atau bidang tidak valid.' };
  if (cleanRole === 'petugas' && cleanBidang === 'Semua') throw { status: 422, message: 'Akun petugas wajib memiliki satu bidang tugas.' };
  if (cleanRole !== 'petugas' && cleanBidang !== 'Semua') throw { status: 422, message: 'Admin dan Kepala Sekolah harus memiliki bidang Semua.' };
  const hash = await bcrypt.hash(String(password), 12);
  const [result]: any = await pool.execute(
    'INSERT INTO users (username, password_hash, nama_lengkap, role, bidang, email, telepon, is_active) VALUES (?, ?, ?, ?, ?, ?, ?, 1)',
    [cleanUsername, hash, cleanName, cleanRole, cleanBidang, email ? String(email).trim() : null, telepon ? String(telepon).trim() : null]
  );
  return result.insertId;
}

app.post('/api/admin/users', requireAdmin, async (req, res) => {
  try {
    const id = await insertUserAccount(req.body);
    res.status(201).json({ success: true, id });
  } catch (error: any) {
    if (error?.status) return res.status(error.status).json({ error: error.message });
    if (error?.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: 'Username sudah digunakan.' });
    console.error(error); res.status(500).json({ error: 'Gagal membuat akun.' });
  }
});

app.post('/api/admin/users/bulk', requireAdmin, async (req, res) => {
  try {
    const items = Array.isArray(req.body?.users) ? req.body.users : [];
    if (items.length === 0) return res.status(400).json({ error: 'Daftar pengguna CSV kosong.' });
    if (items.length > 200) return res.status(422).json({ error: 'Maksimal 200 akun per unggahan.' });
    let created = 0;
    const errors: string[] = [];
    for (let i = 0; i < items.length; i++) {
      try {
        await insertUserAccount(items[i]);
        created++;
      } catch (err: any) {
        const label = items[i]?.username || `baris ${i + 1}`;
        const msg = err?.code === 'ER_DUP_ENTRY' ? 'Username sudah digunakan' : (err?.message || 'Gagal menyimpan');
        errors.push(`${label}: ${msg}`);
      }
    }
    if (created === 0) return res.status(422).json({ error: errors[0] || 'Tidak ada akun yang berhasil dibuat.', errors });
    res.status(201).json({ success: true, created, errors });
  } catch (error) {
    console.error(error); res.status(500).json({ error: 'Gagal memproses unggahan massal.' });
  }
});

app.put('/api/admin/users/:id', requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { namaLengkap, role, bidang, email, telepon, isActive, password } = req.body || {};
    if (!Number.isInteger(id) || id < 1) return res.status(400).json({ error: 'ID pengguna tidak valid.' });
    if (role && !validRole(role)) return res.status(422).json({ error: 'Peran tidak valid.' });
    if (bidang && !validBidang(bidang)) return res.status(422).json({ error: 'Bidang tidak valid.' });
    const [found]: any = await pool.execute('SELECT id, role FROM users WHERE id = ?', [id]);
    if (!found.length) return res.status(404).json({ error: 'Pengguna tidak ditemukan.' });
    if (id === req.session.user?.id && isActive === false) return res.status(422).json({ error: 'Administrator tidak dapat menonaktifkan akunnya sendiri.' });
    if (found[0].role === 'admin' && isActive === false) {
      const [admins]: any = await pool.execute("SELECT COUNT(*) AS total FROM users WHERE role = 'admin' AND is_active = 1");
      if (Number(admins[0].total) <= 1) return res.status(422).json({ error: 'Akun administrator aktif terakhir tidak boleh dinonaktifkan.' });
    }
    const nextRole = role || found[0].role;
    const nextBidang = bidang || (nextRole === 'petugas' ? 'Sarpras' : 'Semua');
    if (nextRole === 'petugas' && nextBidang === 'Semua') return res.status(422).json({ error: 'Petugas wajib memiliki satu bidang.' });
    if (nextRole !== 'petugas' && nextBidang !== 'Semua') return res.status(422).json({ error: 'Admin dan Kepala Sekolah harus memiliki bidang Semua.' });
    const fields = ['nama_lengkap = ?', 'role = ?', 'bidang = ?', 'email = ?', 'telepon = ?', 'is_active = ?'];
    const values: any[] = [String(namaLengkap || '').trim(), nextRole, nextBidang, email || null, telepon || null, isActive === false ? 0 : 1];
    if (!values[0] || values[0].length > 100) return res.status(422).json({ error: 'Nama lengkap tidak valid.' });
    if (password) {
      if (String(password).length < 10) return res.status(422).json({ error: 'Password baru minimal 10 karakter.' });
      fields.push('password_hash = ?'); values.push(await bcrypt.hash(String(password), 12));
    }
    values.push(id);
    await pool.execute(`UPDATE users SET ${fields.join(', ')} WHERE id = ?`, values);
    res.json({ success: true });
  } catch (error) { console.error(error); res.status(500).json({ error: 'Gagal memperbarui akun.' }); }
});

// Middleware otorisasi data: petugas dibatasi bidang; admin/kepsek dapat melihat semua.
app.get('/api/access/scope', requireAuth, (req: AuthRequest, res) => {
  const user = req.session.user!;
  res.json({ role: user.role, bidang: user.role === 'petugas' ? user.bidang : 'Semua' });
});

app.get('/api/kepsek/profile', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = req.session.user!;
    if (!['admin', 'kepala_sekolah'].includes(user.role)) return res.status(403).json({ error: 'Akses ditolak.' });
    if (user.role === 'kepala_sekolah') return res.json({ namaLengkap: user.namaLengkap });
    const [rows]: any = await pool.execute("SELECT nama_lengkap FROM users WHERE role = 'kepala_sekolah' AND is_active = 1 ORDER BY id ASC LIMIT 1");
    res.json({ namaLengkap: rows[0]?.nama_lengkap || '' });
  } catch (error) {
    console.error('Kepsek profile error:', error);
    res.status(500).json({ error: 'Gagal memuat nama kepala sekolah.' });
  }
});

// Gemini client is created lazily so the app can start without an AI key.
const createGeminiClient = () => new GoogleGenAI({ apiKey: (process.env.GEMINI_API_KEY || '').trim(), httpOptions: { timeout: 15000, headers: { 'User-Agent': 'portal-pengaduan-smkn6-jember' } } });
app.post('/api/gemini/chat', requireAuth, async (req, res) => {
  try {
    const { messages, model, systemInstruction, complaintsContext } = req.body;
    if (!messages || !Array.isArray(messages) || messages.length === 0) return res.status(400).json({ error: 'Messages array is required.' });
    if (!(process.env.GEMINI_API_KEY || '').trim()) return res.status(503).json({ error: 'GEMINI_API_KEY belum dikonfigurasi pada server.' });
    const user = (req as AuthRequest).session.user;
    if (!user || !['admin', 'kepala_sekolah'].includes(user.role)) return res.status(403).json({ error: 'Asisten AI hanya tersedia untuk Kepala Sekolah dan Administrator.' });
    const basePrompt = systemInstruction || 'Anda adalah Asisten Eksekutif Kepala Sekolah SMK Negeri 6 Jember. Berikan analisis pengaduan, evaluasi urgensi, draf disposisi, dan rekomendasi kebijakan secara formal, santun, terstruktur, dan solutif.';
    const ai = createGeminiClient();
    const mapped = messages
      .filter((m: { text?: string }) => String(m?.text || '').trim().length > 0)
      .map((m: { role: string; text: string }) => ({ role: m.role === 'model' || m.role === 'assistant' ? 'model' : 'user', parts: [{ text: String(m.text) }] }));
    const firstUserIdx = mapped.findIndex((m: { role: string }) => m.role === 'user');
    const contents = firstUserIdx >= 0 ? mapped.slice(firstUserIdx) : mapped;
    if (contents.length === 0) return res.status(400).json({ error: 'Pesan pengguna tidak boleh kosong.' });
    const candidates = Array.from(new Set([
      model || 'gemini-3.6-flash',
      'gemini-3.6-flash',
      'gemini-3.5-flash',
      'gemini-3.5-flash-lite',
      'gemini-3.7-flash',
      'gemini-3.1-flash-lite',
      'gemini-3-flash-preview',
      'gemini-flash-lite-latest'
    ]));
    for (const candidate of candidates) {
      try {
        const response = await ai.models.generateContent({ model: candidate, contents, config: { systemInstruction: complaintsContext ? `${basePrompt}\n\nDATA PENGADUAN:\n${complaintsContext}` : basePrompt } });
        if (response.text) return res.json({ reply: response.text, model: candidate });
      } catch (e) { console.warn(`Gemini model ${candidate} gagal`, e); }
    }
    return res.status(503).json({ error: 'Layanan AI belum dapat diakses. Silakan coba kembali.' });
  } catch (err) { console.error('Gemini error:', err); return res.status(500).json({ error: 'Gagal memproses permintaan AI.' }); }
});

async function startServer() {
  if (!process.env.SESSION_SECRET || process.env.SESSION_SECRET.length < 32 || process.env.SESSION_SECRET.startsWith('GANTI_')) {
    console.error('SESSION_SECRET wajib diisi dengan string acak minimal 32 karakter pada file .env.');
    process.exit(1);
  }
  // Fail fast for a misconfigured database rather than silently using demo accounts.
  try { await pool.query('SELECT 1'); }
  catch (error) { console.error('Koneksi MySQL gagal. Periksa DB_HOST, DB_NAME, DB_USER, DB_PASS.', error); process.exit(1); }
  const httpServer = createHttpServer(app);
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const hmrDisabled = process.env.DISABLE_HMR === 'true';
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: hmrDisabled ? false : { server: httpServer }
      },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (_req, res) => res.sendFile(path.resolve(__dirname, 'dist', 'index.html')));
  }
  httpServer.listen(port, () => console.log(`Portal Pengaduan SMKN 6 Jember berjalan pada port ${port}`));
}
startServer();
