import React, { useEffect, useState } from 'react';
import { X, Users, Plus, RefreshCw, ShieldCheck, UserRound, Power, Upload, KeyRound } from 'lucide-react';

type Role = 'admin' | 'petugas' | 'kepala_sekolah';
type Account = {
  id: number;
  username: string;
  nama_lengkap: string;
  role: Role;
  bidang: string;
  email?: string | null;
  telepon?: string | null;
  is_active: boolean;
};

const BIDANG = ['Sarpras', 'Kesiswaan', 'Kurikulum', 'Humas', 'BK', 'Tata Usaha'];

function splitCsvLine(line: string, delimiter: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function parseUsersCsv(text: string) {
  const lines = text
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length === 0) return [];

  const firstLine = lines[0];
  const delimiter = firstLine.includes(';') && !firstLine.includes(',') ? ';' : ',';
  const rows = lines.map((line) => splitCsvLine(line, delimiter));

  const startIdx = rows[0][0]?.toLowerCase() === 'username' ? 1 : 0;
  return rows.slice(startIdx).map((cols) => {
    const [rawUsername = '', rawNama = '', rawPassword = '', rawRole = '', rawBidang = '', rawEmail = ''] = cols;
    const roleValue = (rawRole || 'petugas').toLowerCase() as Role;
    const bidangValue = roleValue === 'petugas' ? rawBidang : rawBidang || 'Semua';
    return {
      username: rawUsername.toLowerCase(),
      namaLengkap: rawNama,
      password: rawPassword,
      role: roleValue,
      bidang: bidangValue,
      email: rawEmail,
    };
  });
}

export const AdminUserManagement: React.FC<{ isOpen: boolean; onClose: () => void }> = ({ isOpen, onClose }) => {
  const [users, setUsers] = useState<Account[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [username, setUsername] = useState('');
  const [namaLengkap, setNamaLengkap] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<Role>('petugas');
  const [bidang, setBidang] = useState('Sarpras');
  const [email, setEmail] = useState('');
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [resettingId, setResettingId] = useState<number | null>(null);

  const loadUsers = async () => {
    setLoading(true);
    setError('');
    try {
      const r = await fetch('/api/admin/users', { credentials: 'include' });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error || 'Gagal memuat pengguna.');
      setUsers(data.users || []);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal memuat data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) loadUsers();
  }, [isOpen]);

  const createUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const r = await fetch('/api/admin/users', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username,
          namaLengkap,
          password,
          role,
          bidang: role === 'petugas' ? bidang : 'Semua',
          email,
        }),
      });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error || 'Gagal membuat akun.');
      setNotice('Akun berhasil dibuat. Berikan username dan password kepada pemilik akun melalui jalur yang aman.');
      setUsername('');
      setNamaLengkap('');
      setPassword('');
      setEmail('');
      await loadUsers();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal membuat akun.');
    } finally {
      setSaving(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setUploadFile(e.target.files?.[0] ?? null);
  };

  const handleBulkUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadFile) {
      setError('Pilih file CSV terlebih dahulu.');
      return;
    }
    setUploading(true);
    setError('');
    setNotice('');
    try {
      const text = await uploadFile.text();
      const parsedUsers = parseUsersCsv(text);
      if (parsedUsers.length === 0) {
        throw new Error('File CSV kosong atau tidak memiliki baris data.');
      }
      const r = await fetch('/api/admin/users/bulk', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ users: parsedUsers }),
      });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error || 'Gagal mengunggah data akun.');
      const createdCount = typeof data.created === 'number' ? data.created : parsedUsers.length;
      const failedList: string[] = Array.isArray(data.errors) ? data.errors : [];
      if (failedList.length > 0) {
        setNotice(`${createdCount} akun berhasil dibuat. ${failedList.length} baris dilewati: ${failedList.slice(0, 3).join(' | ')}`);
      } else {
        setNotice(`${createdCount} akun petugas berhasil diunggah dan dibuat.`);
      }
      await loadUsers();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal mengunggah data.');
    } finally {
      setUploading(false);
      setUploadFile(null);
    }
  };

  const toggleActive = async (user: Account) => {
    setError('');
    setNotice('');
    try {
      const r = await fetch(`/api/admin/users/${user.id}`, {
        method: 'PUT',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          namaLengkap: user.nama_lengkap,
          role: user.role,
          bidang: user.bidang,
          email: user.email,
          telepon: user.telepon,
          isActive: !user.is_active,
        }),
      });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error || 'Gagal mengubah status akun.');
      setNotice(`Akun ${user.username} ${user.is_active ? 'dinonaktifkan' : 'diaktifkan'}.`);
      await loadUsers();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal mengubah akun.');
    }
  };

  const resetUserPassword = async (user: Account) => {
    if (!window.confirm(`Reset kata sandi akun @${user.username} (${user.nama_lengkap}) ke password default "Pengaduan26"?`)) {
      return;
    }
    setResettingId(user.id);
    setError('');
    setNotice('');
    try {
      const r = await fetch(`/api/admin/users/${user.id}/reset-password`, {
        method: 'POST',
        credentials: 'include',
      });
      const data = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(data.error || 'Gagal mereset kata sandi.');
      setNotice(`Kata sandi akun @${user.username} berhasil direset ke password default: ${data.defaultPassword || 'Pengaduan26'}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal mereset kata sandi.');
    } finally {
      setResettingId(null);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[60] bg-slate-950/55 backdrop-blur-sm p-3 sm:p-6 overflow-y-auto flex items-start justify-center">
      <div className="w-full max-w-4xl my-4 bg-white/95 backdrop-blur-xl rounded-3xl border border-white shadow-2xl overflow-hidden">
        <div className="bg-gradient-to-r from-blue-950 via-indigo-900 to-slate-900 text-white p-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center">
              <Users className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <h2 className="font-bold">Manajemen Pengguna</h2>
              <p className="text-xs text-blue-200">Khusus Administrator · Pembuatan dan pengaturan akun</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-white/10" aria-label="Tutup">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 grid lg:grid-cols-[0.95fr_1.05fr] gap-6">
          <div className="space-y-6">
            <form onSubmit={createUser} className="space-y-3">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <Plus className="w-4 h-4 text-blue-700" /> Buat Akun Baru
              </div>
              <label className="block text-xs font-semibold text-slate-600">
                Nama lengkap
                <input
                  required
                  maxLength={100}
                  value={namaLengkap}
                  onChange={(e) => setNamaLengkap(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 p-2.5 text-sm"
                  placeholder="Nama petugas / pejabat"
                />
              </label>
              <label className="block text-xs font-semibold text-slate-600">
                Username
                <input
                  required
                  minLength={3}
                  maxLength={50}
                  pattern="[a-zA-Z0-9._-]+"
                  value={username}
                  onChange={(e) => setUsername(e.target.value.toLowerCase())}
                  className="mt-1 w-full rounded-xl border border-slate-300 p-2.5 text-sm"
                  placeholder="contoh: petugas_sarpras"
                />
              </label>
              <label className="block text-xs font-semibold text-slate-600">
                Kata sandi sementara
                <input
                  required
                  minLength={10}
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 p-2.5 text-sm"
                  placeholder="Minimal 10 karakter"
                />
              </label>
              <label className="block text-xs font-semibold text-slate-600">
                Peran
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as Role)}
                  className="mt-1 w-full rounded-xl border border-slate-300 p-2.5 text-sm"
                >
                  <option value="petugas">Petugas</option>
                  <option value="kepala_sekolah">Kepala Sekolah</option>
                  <option value="admin">Administrator</option>
                </select>
              </label>
              {role === 'petugas' && (
                <label className="block text-xs font-semibold text-slate-600">
                  Bidang tugas
                  <select
                    value={bidang}
                    onChange={(e) => setBidang(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 p-2.5 text-sm"
                  >
                    {BIDANG.map((b) => (
                      <option key={b}>{b}</option>
                    ))}
                  </select>
                </label>
              )}
              <label className="block text-xs font-semibold text-slate-600">
                Email (opsional)
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 p-2.5 text-sm"
                  placeholder="nama@smkn6jember.sch.id"
                />
              </label>
              <button
                disabled={saving}
                className="w-full rounded-xl bg-blue-900 hover:bg-blue-800 text-white font-bold text-sm py-3 flex justify-center items-center gap-2 disabled:opacity-50"
              >
                <Plus className="w-4 h-4" />
                {saving ? 'Menyimpan...' : 'Buat Akun'}
              </button>
              <p className="text-[11px] text-slate-500">
                Password disimpan sebagai hash bcrypt. Akun petugas wajib memiliki tepat satu bidang tugas.
              </p>
            </form>

            <form onSubmit={handleBulkUpload} className="space-y-3 pt-4 border-t border-slate-200">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <Upload className="w-4 h-4 text-emerald-700" /> Unggah Data Petugas (CSV)
              </div>
              <p className="text-[11px] text-slate-500 leading-relaxed">
                Format kolom: <code className="bg-slate-100 px-1 py-0.5 rounded">username,nama_lengkap,password,role,bidang,email</code> (minimal 10 karakter password).
              </p>
              <input
                type="file"
                accept=".csv,text/csv"
                onChange={handleFileChange}
                className="w-full text-xs text-slate-700 file:mr-3 file:py-2 file:px-3.5 file:rounded-xl file:border-0 file:bg-blue-50 file:text-blue-900 file:font-semibold hover:file:bg-blue-100"
              />
              <button
                disabled={uploading || !uploadFile}
                className="w-full rounded-xl bg-emerald-800 hover:bg-emerald-700 text-white font-bold text-sm py-2.5 flex justify-center items-center gap-2 disabled:opacity-50"
              >
                <Upload className="w-4 h-4" />
                {uploading ? 'Mengunggah...' : 'Unggah CSV Petugas'}
              </button>
            </form>
          </div>

          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <ShieldCheck className="w-4 h-4 text-emerald-700" /> Daftar Akun
              </div>
              <button
                type="button"
                onClick={loadUsers}
                className="p-2 rounded-lg hover:bg-slate-100 text-slate-600"
                title="Muat ulang"
              >
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              </button>
            </div>
            {loading && <p className="text-xs text-slate-500">Memuat data pengguna...</p>}
            <div className="max-h-[520px] overflow-y-auto space-y-2 pr-1">
              {users.map((user) => (
                <div key={user.id} className="border border-slate-200 rounded-xl p-3 flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-800 flex items-center justify-center shrink-0">
                    <UserRound className="w-4 h-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-slate-900 truncate">{user.nama_lengkap}</p>
                    <p className="text-[11px] text-slate-500">
                      @{user.username} · {user.role.replace('_', ' ')} · {user.bidang}
                    </p>
                    <span className={`text-[10px] font-bold ${user.is_active ? 'text-emerald-700' : 'text-red-600'}`}>
                      {user.is_active ? 'AKTIF' : 'NONAKTIF'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => resetUserPassword(user)}
                    disabled={resettingId === user.id}
                    className="p-2 rounded-lg text-amber-700 hover:bg-amber-50 disabled:opacity-40"
                    title="Reset password ke default (Pengaduan26)"
                    aria-label={`Reset password ${user.username}`}
                  >
                    <KeyRound className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleActive(user)}
                    className={`p-2 rounded-lg ${
                      user.is_active ? 'text-red-600 hover:bg-red-50' : 'text-emerald-700 hover:bg-emerald-50'
                    }`}
                    title={user.is_active ? 'Nonaktifkan akun' : 'Aktifkan akun'}
                  >
                    <Power className="w-4 h-4" />
                  </button>
                </div>
              ))}
              {!loading && users.length === 0 && (
                <p className="text-xs text-slate-500 text-center py-8">Belum ada akun terdaftar.</p>
              )}
            </div>
          </section>

          {(error || notice) && (
            <div className={`lg:col-span-2 rounded-xl p-3 text-xs ${error ? 'bg-red-50 text-red-700' : 'bg-emerald-50 text-emerald-800'}`}>
              {error || notice}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
