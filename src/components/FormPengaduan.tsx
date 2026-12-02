import React, { useState, useRef } from 'react';
import { 
  Camera, 
  Image as ImageIcon, 
  Trash2, 
  UploadCloud, 
  CheckCircle, 
  AlertTriangle, 
  Lock, 
  EyeOff, 
  Globe, 
  Copy, 
  Check, 
  ArrowRight,
  ShieldAlert,
  Clock,
  Sparkles,
  WifiOff,
  BookOpen
} from 'lucide-react';
import { KategoriItem, PengaduanItem, PeranPelapor, SifatLaporan, TingkatUrgensi, SchoolBranding } from '../types/pengaduan';
import { KATEGORI_LIST, DEFAULT_BRANDING } from '../data/mockData';
import { CameraCaptureModal } from './CameraCaptureModal';

interface FormPengaduanProps {
  onSubmitPengaduan: (data: Partial<PengaduanItem>) => Promise<PengaduanItem>;
  isOnline: boolean;
  onGoToTracking: (ticketNumber: string) => void;
  onRequestPushForTicket: (ticketNumber: string) => void;
  branding?: SchoolBranding;
}

export const FormPengaduan: React.FC<FormPengaduanProps> = ({
  onSubmitPengaduan,
  isOnline,
  onGoToTracking,
  onRequestPushForTicket,
  branding = DEFAULT_BRANDING
}) => {
  // Form State
  const [judul, setJudul] = useState('');
  const [kategoriId, setKategoriId] = useState<number>(1);
  const [isiPengaduan, setIsiPengaduan] = useState('');
  const [lokasiKejadian, setLokasiKejadian] = useState('');
  const [tanggalKejadian, setTanggalKejadian] = useState(
    new Date().toISOString().split('T')[0]
  );
  const [tingkatUrgensi, setTingkatUrgensi] = useState<TingkatUrgensi>('sedang');
  const [sifatLaporan, setSifatLaporan] = useState<SifatLaporan>('rahasia');
  const [peranPelapor, setPeranPelapor] = useState<PeranPelapor>('siswa');
  const [namaPelapor, setNamaPelapor] = useState('');
  const [kontakPelapor, setKontakPelapor] = useState('');

  // Mobile Photo Upload State
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const [cameraModalOpen, setCameraModalOpen] = useState(false);

  // Submission State
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedTicket, setSubmittedTicket] = useState<PengaduanItem | null>(null);
  const [copied, setCopied] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const selectedKategori = KATEGORI_LIST.find((k) => k.id === kategoriId) || KATEGORI_LIST[0];

  // Handle Photo Selection & Validation
  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setPhotoError(null);
    const file = e.target.files?.[0];
    if (!file) return;

    // Validasi Ukuran (Maksimal 5MB)
    const maxSize = 5 * 1024 * 1024;
    if (file.size > maxSize) {
      setPhotoError('Ukuran berkas terlalu besar. Maksimum ukuran foto adalah 5 MB.');
      e.target.value = '';
      return;
    }

    // Validasi Tipe File
    const validTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/jpg'];
    if (!validTypes.includes(file.type)) {
      setPhotoError('Format berkas tidak didukung. Mohon gunakan format JPG, PNG, atau WEBP.');
      e.target.value = '';
      return;
    }

    setPhotoFile(file);
    const reader = new FileReader();
    reader.onload = (event) => {
      setPhotoPreview(event.target?.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleRemovePhoto = () => {
    if (photoPreview && photoPreview.startsWith('blob:')) {
      URL.revokeObjectURL(photoPreview);
    }
    setPhotoPreview(null);
    setPhotoFile(null);
    setPhotoError(null);
    if (galleryInputRef.current) galleryInputRef.current.value = '';
    if (cameraInputRef.current) cameraInputRef.current.value = '';
  };

  const handleCapturePhoto = (file: File, previewUrl: string) => {
    setPhotoFile(file);
    setPhotoPreview(previewUrl);
    setPhotoError(null);
    setCameraModalOpen(false);
  };

  const handleFallbackToNativeCamera = () => {
    setCameraModalOpen(false);
    cameraInputRef.current?.click();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!isOnline) {
      setErrorMessage('Koneksi internet terputus. Pengiriman pengaduan memerlukan koneksi aktif demi integritas data laporan.');
      return;
    }

    if (!judul.trim() || !isiPengaduan.trim()) {
      setErrorMessage('Harap lengkapi judul dan isi rincian pengaduan.');
      return;
    }

    if (sifatLaporan !== 'anonim' && !namaPelapor.trim()) {
      setErrorMessage('Mohon cantumkan nama pelapor atau pilih opsi "Anonim" jika ingin merahasiakan identitas.');
      return;
    }

    setIsSubmitting(true);
    setUploadProgress(15);

    // Simulasi progress upload file jika ada foto
    const interval = setInterval(() => {
      setUploadProgress((prev) => {
        if (prev >= 90) {
          clearInterval(interval);
          return 90;
        }
        return prev + 25;
      });
    }, 150);

    try {
      const newReportData: Partial<PengaduanItem> = {
        judul: judul.trim(),
        kategoriId: selectedKategori.id,
        kategoriNama: selectedKategori.nama,
        bidang: selectedKategori.bidang,
        isiPengaduan: isiPengaduan.trim(),
        lokasiKejadian: lokasiKejadian.trim() || 'Lingkungan SMKN 6 Jember',
        tanggalKejadian,
        tingkatUrgensi,
        sifatLaporan,
        peranPelapor,
        namaPelapor: sifatLaporan === 'anonim' ? 'Anonim (Dirahasiakan)' : namaPelapor.trim(),
        kontakPelapor: sifatLaporan === 'anonim' ? '' : kontakPelapor.trim(),
        buktiFoto: photoPreview || undefined,
        status: 'menunggu'
      };

      const result = await onSubmitPengaduan(newReportData);
      clearInterval(interval);
      setUploadProgress(100);

      setTimeout(() => {
        setSubmittedTicket(result);
        setIsSubmitting(false);
        // Reset form
        setJudul('');
        setIsiPengaduan('');
        setLokasiKejadian('');
        handleRemovePhoto();
      }, 400);

    } catch (err: unknown) {
      clearInterval(interval);
      setIsSubmitting(false);
      setErrorMessage(err instanceof Error ? err.message : 'Terjadi kegagalan saat mengirim laporan. Silakan coba kembali.');
    }
  };

  const copyTicket = () => {
    if (submittedTicket) {
      navigator.clipboard.writeText(submittedTicket.nomorTiket);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-6 pb-24 md:pb-12">
      
      {/* Intro Banner - Apple Liquid Glass Style */}
      <div className="mb-6 liquid-glass-dark rounded-3xl p-6 sm:p-8 text-white shadow-2xl relative overflow-hidden border border-white/20">
        <div className="relative z-10">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-blue-200 border border-white/20 text-xs font-semibold mb-3 backdrop-blur-md shadow-2xs">
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <span>Layanan Pengaduan & Aspirasi Digital {branding.namaSingkat}</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black tracking-tight leading-snug">
            Sampaikan Pengaduan di {branding.namaSekolah}
          </h1>
          <p className="text-xs sm:text-sm text-slate-200 mt-2 leading-relaxed">
            Laporan Anda langsung didistribusikan ke bagian berwenang (Sarpras, Kesiswaan, Kurikulum, BK, Humas, TU) serta dipantau langsung oleh pimpinan sekolah.
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <a
              href="/pamflet-klien.html"
              target="_blank"
              rel="noopener noreferrer"
              className="h-9 inline-flex items-center gap-2 px-3.5 rounded-full bg-white/15 hover:bg-white/25 border border-white/30 text-white text-xs font-semibold backdrop-blur-md transition-all shadow-2xs whitespace-nowrap"
              title="Buka atau Cetak Pamflet Panduan Penggunaan Portal Pengaduan"
            >
              <BookOpen className="w-4 h-4 text-amber-300 shrink-0" />
              <span>Panduan</span>
            </a>
          </div>
        </div>
        <div className="absolute right-0 bottom-0 translate-x-8 translate-y-8 w-52 h-52 rounded-full bg-blue-500/25 blur-3xl pointer-events-none"></div>
      </div>

      {/* SUCCESS MODAL ON SUBMIT - Apple Liquid Glass */}
      {submittedTicket && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-md p-4 animate-fade-in">
          <div className="liquid-glass-card rounded-3xl max-w-md w-full p-7 shadow-2xl border border-white/80 text-center animate-scale-up">
            <div className="w-16 h-16 rounded-2xl bg-emerald-100/90 text-emerald-600 flex items-center justify-center mx-auto mb-4 shadow-sm border border-emerald-200/60">
              <CheckCircle className="w-10 h-10" />
            </div>
            
            <h3 className="text-xl font-bold text-slate-900">Pengaduan Berhasil Dikirim!</h3>
            <p className="text-xs text-slate-500 mt-1">
              Laporan Anda telah tersimpan di sistem dan didisposisikan ke Bagian <strong>{submittedTicket.bidang}</strong>.
            </p>

            {/* Ticket Box */}
            <div className="my-5 p-4 bg-white/60 backdrop-blur-xs rounded-2xl border border-blue-200/60 shadow-inner text-center">
              <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
                Kode Pelacakan Tiket Anda
              </span>
              <div className="text-2xl font-black text-blue-900 tracking-wider my-1 font-mono">
                {submittedTicket.nomorTiket}
              </div>
              <p className="text-[11px] text-slate-500">
                Simpan kode ini untuk memantau status penanganan tanpa perlu login.
              </p>
              <button
                onClick={copyTicket}
                className="mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-blue-50 border border-slate-300/80 hover:border-blue-400 text-slate-700 text-xs font-semibold rounded-xl shadow-2xs transition"
              >
                {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                <span>{copied ? 'Tersalin ke Clipboard' : 'Salin Kode Tiket'}</span>
              </button>
            </div>

            {/* Action Buttons */}
            <div className="space-y-2">
              <button
                onClick={() => {
                  onRequestPushForTicket(submittedTicket.nomorTiket);
                  onGoToTracking(submittedTicket.nomorTiket);
                }}
                className="w-full py-3 px-4 liquid-glass-btn text-white rounded-xl text-xs sm:text-sm font-bold shadow-md transition flex items-center justify-center gap-2"
              >
                <span>Lacak Status & Aktifkan Notifikasi</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                onClick={() => setSubmittedTicket(null)}
                className="w-full py-2.5 px-4 bg-white/70 hover:bg-white text-slate-700 rounded-xl text-xs font-semibold border border-slate-200/80 transition"
              >
                Kirim Pengaduan Baru Lainnya
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Form Card - Apple Liquid Glass */}
      <form onSubmit={handleSubmit} className="liquid-glass-card rounded-3xl p-6 sm:p-8 space-y-6">
        
        {/* Error Alert */}
        {errorMessage && (
          <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-xs sm:text-sm text-red-800 flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* 1. Sifat Laporan (Privacy Switcher) */}
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-2">
            Privasi & Sifat Pengaduan <span className="text-red-500">*</span>
          </label>
          <div className="grid grid-cols-3 gap-2 sm:gap-3">
            {/* Rahasia */}
            <button
              type="button"
              onClick={() => setSifatLaporan('rahasia')}
              className={`p-3 rounded-xl border text-left transition flex flex-col justify-between ${
                sifatLaporan === 'rahasia'
                  ? 'border-blue-600 bg-blue-50/60 ring-2 ring-blue-500/20'
                  : 'border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className="flex items-center justify-between">
                <Lock className={`w-4 h-4 ${sifatLaporan === 'rahasia' ? 'text-blue-700' : 'text-slate-400'}`} />
                {sifatLaporan === 'rahasia' && <span className="w-2 h-2 rounded-full bg-blue-600"></span>}
              </div>
              <div className="mt-2">
                <p className="text-xs font-bold text-slate-900">Rahasia</p>
                <p className="text-[10px] text-slate-500 leading-tight">Hanya petugas berwenang yang melihat nama Anda.</p>
              </div>
            </button>

            {/* Anonim */}
            <button
              type="button"
              onClick={() => setSifatLaporan('anonim')}
              className={`p-3 rounded-xl border text-left transition flex flex-col justify-between ${
                sifatLaporan === 'anonim'
                  ? 'border-blue-600 bg-blue-50/60 ring-2 ring-blue-500/20'
                  : 'border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className="flex items-center justify-between">
                <EyeOff className={`w-4 h-4 ${sifatLaporan === 'anonim' ? 'text-blue-700' : 'text-slate-400'}`} />
                {sifatLaporan === 'anonim' && <span className="w-2 h-2 rounded-full bg-blue-600"></span>}
              </div>
              <div className="mt-2">
                <p className="text-xs font-bold text-slate-900">Anonim</p>
                <p className="text-[10px] text-slate-500 leading-tight">Identitas tidak dicatat sama sekali di database.</p>
              </div>
            </button>

            {/* Publik */}
            <button
              type="button"
              onClick={() => setSifatLaporan('publik')}
              className={`p-3 rounded-xl border text-left transition flex flex-col justify-between ${
                sifatLaporan === 'publik'
                  ? 'border-blue-600 bg-blue-50/60 ring-2 ring-blue-500/20'
                  : 'border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className="flex items-center justify-between">
                <Globe className={`w-4 h-4 ${sifatLaporan === 'publik' ? 'text-blue-700' : 'text-slate-400'}`} />
                {sifatLaporan === 'publik' && <span className="w-2 h-2 rounded-full bg-blue-600"></span>}
              </div>
              <div className="mt-2">
                <p className="text-xs font-bold text-slate-900">Publik</p>
                <p className="text-[10px] text-slate-500 leading-tight">Dapat ditampilkan pada papan aspirasi umum.</p>
              </div>
            </button>
          </div>
        </div>

        {/* 2. Identitas Pelapor (Disembunyikan jika Anonim) */}
        {sifatLaporan !== 'anonim' && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 bg-slate-50 rounded-xl border border-slate-200">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Peran Anda di Sekolah
              </label>
              <select
                value={peranPelapor}
                onChange={(e) => setPeranPelapor(e.target.value as PeranPelapor)}
                className="w-full text-xs bg-white border border-slate-300 rounded-lg p-2.5 focus:ring-2 focus:ring-blue-500 focus:outline-none"
              >
                <option value="siswa">Siswa SMKN 6</option>
                <option value="wali_murid">Orang Tua / Wali Murid</option>
                <option value="guru_karyawan">Guru / Tenaga Pendidik</option>
                <option value="masyarakat">Masyarakat / Alumni</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Nama Lengkap / Inisial <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={namaPelapor}
                onChange={(e) => setNamaPelapor(e.target.value)}
                placeholder="Contoh: Muhammad Ilham (XII RPL 1)"
                required={true}
                className="w-full text-xs bg-white border border-slate-300 rounded-lg p-2.5 focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                No. WhatsApp / Email (Opsional)
              </label>
              <input
                type="text"
                value={kontakPelapor}
                onChange={(e) => setKontakPelapor(e.target.value)}
                placeholder="0812xxxx / email@..."
                className="w-full text-xs bg-white border border-slate-300 rounded-lg p-2.5 focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>
          </div>
        )}

        {/* 3. Kategori Pengaduan & Bidang Distribusi Otomatis */}
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-2">
            Kategori Pengaduan & Bidang Penanggung Jawab <span className="text-red-500">*</span>
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {KATEGORI_LIST.map((kat) => (
              <label
                key={kat.id}
                onClick={() => setKategoriId(kat.id)}
                className={`p-3 rounded-xl border text-left cursor-pointer transition flex items-start gap-3 ${
                  kategoriId === kat.id
                    ? 'border-blue-600 bg-blue-50/70 ring-2 ring-blue-500/20'
                    : 'border-slate-200 hover:border-slate-300 bg-white'
                }`}
              >
                <input
                  type="radio"
                  name="kategori"
                  checked={kategoriId === kat.id}
                  onChange={() => setKategoriId(kat.id)}
                  className="mt-1 text-blue-600 focus:ring-blue-500"
                />
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900">{kat.nama}</span>
                    <span className="text-[10px] font-semibold bg-blue-100 text-blue-800 px-1.5 py-0.5 rounded">
                      {kat.bidang}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1 line-clamp-2 leading-tight">
                    {kat.deskripsi}
                  </p>
                  <span className="text-[10px] text-slate-400 mt-1 flex items-center gap-1">
                    <Clock className="w-3 h-3" /> SLA Respon: ~{kat.slaHari} hari kerja
                  </span>
                </div>
              </label>
            ))}
          </div>
        </div>

        {/* 4. Judul & Rincian Pengaduan */}
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
              Judul Pengaduan <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={judul}
              onChange={(e) => setJudul(e.target.value)}
              placeholder="Contoh: Proyektor Lab RPL 2 Mati Saat Jam Praktikum"
              required
              className="w-full text-xs sm:text-sm bg-white border border-slate-300 rounded-xl p-3 focus:ring-2 focus:ring-blue-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
              Isi Rincian Pengaduan <span className="text-red-500">*</span>
            </label>
            <textarea
              value={isiPengaduan}
              onChange={(e) => setIsiPengaduan(e.target.value)}
              rows={4}
              placeholder="Jelaskan secara runtut apa masalah yang terjadi, waktu kejadian, pihak terkait, dan harapan penyelesaian..."
              required
              className="w-full text-xs sm:text-sm bg-white border border-slate-300 rounded-xl p-3 focus:ring-2 focus:ring-blue-500 focus:outline-none leading-relaxed"
            />
          </div>

          {/* Lokasi & Urgensi */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Lokasi Spesifik Kejadian
              </label>
              <input
                type="text"
                value={lokasiKejadian}
                onChange={(e) => setLokasiKejadian(e.target.value)}
                placeholder="Contoh: Gedung B Lantai 2 / Parkir Belakang"
                className="w-full text-xs bg-white border border-slate-300 rounded-lg p-2.5 focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Tingkat Urgensi Laporan
              </label>
              <select
                value={tingkatUrgensi}
                onChange={(e) => setTingkatUrgensi(e.target.value as TingkatUrgensi)}
                className="w-full text-xs bg-white border border-slate-300 rounded-lg p-2.5 focus:ring-2 focus:ring-blue-500 focus:outline-none font-medium"
              >
                <option value="rendah">Rendah (Penyelesaian santai 3-5 hari)</option>
                <option value="sedang">Sedang (Prioritas standar 2-3 hari)</option>
                <option value="tinggi">Tinggi / Darurat (Mendesak & butuh penanganan segera)</option>
              </select>
            </div>
          </div>
        </div>

        {/* 5. FITUR UNGGAH FOTO MELALUI PONSEL (Section 6) */}
        <div className="border-t border-slate-200 pt-5">
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
            Unggah Foto Bukti Kejadian (Kamera / Galeri Ponsel)
          </label>
          <p className="text-[11px] text-slate-500 mb-3">
            Format: JPG, PNG, WEBP. Maksimal ukuran berkas: 5 MB.
          </p>

          {/* Hidden Inputs for Gallery & Direct Camera */}
          <input
            type="file"
            ref={galleryInputRef}
            onChange={handlePhotoChange}
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
          />
          <input
            type="file"
            ref={cameraInputRef}
            onChange={handlePhotoChange}
            accept="image/*"
            capture="environment"
            className="hidden"
          />

          {/* Error Message for Upload */}
          {photoError && (
            <div className="p-3 mb-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 text-red-500" />
              <span>{photoError}</span>
            </div>
          )}

          {/* Upload Controls or Preview Card */}
          {!photoPreview ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Option A: Pick from Gallery */}
              <button
                type="button"
                onClick={() => galleryInputRef.current?.click()}
                className="p-4 border-2 border-dashed border-slate-300 hover:border-blue-500 hover:bg-blue-50/50 rounded-2xl text-center transition flex flex-col items-center justify-center gap-2 group active:scale-98 min-h-[112px]"
              >
                <div className="w-11 h-11 rounded-2xl bg-slate-100 group-hover:bg-blue-100 text-slate-700 group-hover:text-blue-700 flex items-center justify-center transition shadow-2xs">
                  <ImageIcon className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-800">Galeri</p>
                  <p className="text-[10px] text-slate-500">Pilih foto tersimpan</p>
                </div>
              </button>

              {/* Option B: Direct Camera Capture */}
              <button
                type="button"
                onClick={() => setCameraModalOpen(true)}
                className="p-4 border-2 border-dashed border-slate-300 hover:border-blue-500 hover:bg-blue-50/50 rounded-2xl text-center transition flex flex-col items-center justify-center gap-2 group active:scale-98 min-h-[112px]"
              >
                <div className="w-11 h-11 rounded-2xl bg-slate-100 group-hover:bg-blue-100 text-slate-700 group-hover:text-blue-700 flex items-center justify-center transition shadow-2xs">
                  <Camera className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-800">Kamera</p>
                  <p className="text-[10px] text-slate-500">Ambil foto langsung</p>
                </div>
              </button>
            </div>
          ) : (
            /* Selected Photo Preview with Remove Action */
            <div className="relative rounded-xl border border-slate-200 overflow-hidden bg-slate-900 group">
              <img
                src={photoPreview}
                alt="Pratinjau Foto Bukti"
                className="w-full h-56 object-cover opacity-90 group-hover:opacity-100 transition"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent flex items-end justify-between p-4">
                <div className="text-white text-xs">
                  <p className="font-bold flex items-center gap-1.5">
                    <CheckCircle className="w-4 h-4 text-emerald-400" />
                    Foto Bukti Terpilih
                  </p>
                  {photoFile && (
                    <p className="text-[10px] text-slate-300">
                      {(photoFile.size / 1024 / 1024).toFixed(2)} MB • {photoFile.type}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={handleRemovePhoto}
                  className="h-9 px-3 bg-red-600 hover:bg-red-700 text-white rounded-full text-xs font-semibold flex items-center gap-1.5 shadow-md active:scale-95 transition whitespace-nowrap shrink-0"
                  title="Hapus foto ini"
                >
                  <Trash2 className="w-4 h-4 shrink-0" />
                  <span>Hapus</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Progress Bar while uploading */}
        {isSubmitting && (
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs font-semibold text-slate-600">
              <span>Mengunggah data & memverifikasi di server...</span>
              <span>{uploadProgress}%</span>
            </div>
            <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
              <div 
                className="h-full bg-gradient-to-r from-blue-600 to-indigo-600 transition-all duration-300"
                style={{ width: `${uploadProgress}%` }}
              ></div>
            </div>
          </div>
        )}

        {/* Submit Button */}
        <div className="pt-2">
              <button
                type="submit"
                disabled={isSubmitting || !isOnline}
                className="w-full h-12 px-6 bg-gradient-to-r from-blue-900 via-indigo-900 to-blue-800 hover:from-blue-800 hover:to-indigo-800 text-white text-sm font-bold rounded-2xl shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 disabled:opacity-50 active:scale-99"
              >
                {isSubmitting ? (
                  <>
                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin shrink-0"></div>
                    <span>Mengirim...</span>
                  </>
                ) : !isOnline ? (
                  <>
                    <WifiOff className="w-5 h-5 shrink-0" />
                    <span>Offline</span>
                  </>
                ) : (
                  <>
                    <UploadCloud className="w-5 h-5 shrink-0" />
                    <span>Kirim Pengaduan</span>
                  </>
                )}
              </button>
          <p className="text-center text-[11px] text-slate-400 mt-2">
            Dengan mengirimkan laporan, Anda menyetujui penanganan laporan oleh Satgas Pengaduan SMKN 6 Jember.
          </p>
        </div>

      </form>

      {/* Direct Live Camera Modal */}
      <CameraCaptureModal
        isOpen={cameraModalOpen}
        onClose={() => setCameraModalOpen(false)}
        onCapture={handleCapturePhoto}
        onFallbackToNative={handleFallbackToNativeCamera}
      />
    </div>
  );
};
