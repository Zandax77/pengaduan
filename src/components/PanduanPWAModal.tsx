import React, { useState } from 'react';
import { 
  BookOpen, 
  Smartphone, 
  Apple, 
  Lock, 
  Database, 
  CheckCircle2, 
  Copy, 
  Check, 
  Terminal, 
  FolderTree, 
  Server,
  Layers,
  ShieldCheck,
  Building2,
  LogIn
} from 'lucide-react';
import { UserSession, SchoolBranding } from '../types/pengaduan';

interface PanduanPWAModalProps {
  currentUser: UserSession;
  branding: SchoolBranding;
  onOpenLoginModal?: () => void;
  onOpenBrandingModal?: () => void;
}

export const PanduanPWAModal: React.FC<PanduanPWAModalProps> = ({
  currentUser,
  branding,
  onOpenLoginModal,
  onOpenBrandingModal
}) => {
  const [activeTab, setActiveTab] = useState<'android' | 'ios' | 'https' | 'php_mysql' | 'checklist'>('android');
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  // Akses Khusus Administrator
  if (currentUser.role !== 'admin') {
    return (
      <div className="max-w-md mx-auto my-12 px-4 text-center animate-fade-in">
        <div className="bg-white rounded-2xl p-8 border border-slate-200 shadow-xl space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-red-100 text-red-700 flex items-center justify-center mx-auto shadow-inner">
            <Lock className="w-8 h-8" />
          </div>
          <h2 className="text-xl font-bold text-slate-900">Akses Khusus Administrator</h2>
          <p className="text-xs text-slate-600 leading-relaxed">
            Halaman Panduan PWA & Dokumentasi Arsitektur PHP Native hanya diperuntukkan bagi Administrator Sistem sekolah demi keamanan konfigurasi server dan pangkalan data.
          </p>
          <button
            onClick={onOpenLoginModal}
            className="w-full py-3 px-4 bg-blue-900 hover:bg-blue-800 text-white rounded-xl text-xs sm:text-sm font-bold shadow-md transition flex items-center justify-center gap-2"
          >
            <LogIn className="w-4 h-4" />
            <span>Masuk sebagai Administrator</span>
          </button>
        </div>
      </div>
    );
  }

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedCode(id);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  const checklistItems = [
    { num: 1, title: 'Manifest terbaca dengan benar', desc: 'File manifest.webmanifest dapat diakses via root atau public dengan mime-type application/manifest+json.' },
    { num: 2, title: 'Ikon tampil pada Android dan iOS', desc: 'Tersedia icon-192.png, icon-512.png (maskable & any), dan apple-touch-icon.png (180x180).' },
    { num: 3, title: 'Instalasi PWA berfungsi pada browser yang mendukung', desc: 'Event beforeinstallprompt ditangkap dengan aman dan memicu tombol Instal Aplikasi.' },
    { num: 4, title: 'Panduan Add to Home Screen tampil pada Safari iOS', desc: 'Modal instruksi visual langkah Safari Share -> Add to Home Screen siap digunakan.' },
    { num: 5, title: 'Aplikasi terbuka dalam mode standalone', desc: 'Dikonfigurasi "display": "standalone" tanpa bilah URL browser saat diluncurkan dari layar utama.' },
    { num: 6, title: 'Layout tidak mengalami horizontal overflow', desc: 'Semua komponen menggunakan max-w responsif, flex-wrap, dan overflow-x-hidden.' },
    { num: 7, title: 'Formulir pengaduan nyaman via layar sentuh', desc: 'Target sentuh tombol minimal 44px, ukuran font input aman dari auto-zoom iOS (>= 16px desktop/mobile fit).' },
    { num: 8, title: 'Kamera dan galeri dapat digunakan', desc: 'Tersedia input galeri (accept="image/*") dan kamera langsung (capture="environment").' },
    { num: 9, title: 'Unggah foto tetap divalidasi backend PHP', desc: 'api/pengaduan.php memeriksa MIME type biner asli (finfo), batas 5MB, dan whitelist format.' },
    { num: 10, title: 'Service Worker berhasil terdaftar', desc: 'service-worker.js aktif dengan scope "/" dan penanganan lifecycle update.' },
    { num: 11, title: 'Pembaruan Service Worker aman bagi sesi', desc: 'Menggunakan skipWaiting terkendali tanpa merusak cookie session atau data pengguna.' },
    { num: 12, title: 'Halaman offline tidak memuat data sensitif', desc: 'offline.html dirancang informatif tanpa mengekspos tiket pribadi atau riwayat sesi pengguna.' },
    { num: 13, title: 'Endpoint pengaduan tidak dilayani dari cache', desc: 'Semua route /api/, /auth/, /admin/, /upload/ diproteksi strictly Network-Only.' },
    { num: 14, title: 'Notifikasi dalam aplikasi tetap berfungsi', desc: 'Lonceng notifikasi internal bekerja independen walau Web Push ditolak atau tidak didukung.' },
    { num: 15, title: 'Web Push diuji pada OS yang didukung', desc: 'Menggunakan Web Push API & VAPID, dengan pesan layar kunci yang aman dari kebocoran data rahasia.' },
    { num: 16, title: 'Aplikasi berfungsi di subdirektori hosting', desc: 'Dukungan path relatif dan scope terisolasi jika dipasang pada domain.sch.id/pengaduan/.' },
    { num: 17, title: 'Sesi login dan logout tetap aman', desc: 'Session PHP Native menggunakan HttpOnly dan SameSite flag pada server HTTPS.' },
    { num: 18, title: 'Pengiriman laporan gagal secara jelas saat offline', desc: 'Sistem memberi peringatan jelas bahwa pengiriman baru butuh internet aktif, bukan klaim palsu.' },
    { num: 19, title: 'Pencegahan pengiriman laporan ganda', desc: 'Formulir memblokir tombol klik ganda saat proses transmisi ke server berlangsung.' },
    { num: 20, title: 'Aplikasi tetap prima di browser desktop', desc: 'Layout desktop memiliki bilah navigasi lengkap, dashboard multi-kolom, dan tabel komprehensif.' }
  ];

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 pb-24 md:pb-12 space-y-6">
      
      {/* Header Banner - Apple Liquid Glass Style */}
      <div className="liquid-glass-dark rounded-3xl p-6 sm:p-8 text-white shadow-2xl flex flex-col md:flex-row md:items-center justify-between gap-4 border border-white/20">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-blue-300 uppercase tracking-wider mb-2">
            <BookOpen className="w-4 h-4 text-amber-400" />
            <span>Pusat Administrasi & Pengaturan Sekolah</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black tracking-tight">
            Pusat Integrasi PWA & Dokumentasi PHP {branding.namaSingkat}
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-2xl leading-relaxed">
            Dokumentasi teknis untuk administrator sekolah ({currentUser.namaLengkap}) dalam mengelola PWA, server HTTPS, dan pangkalan data MySQL.
          </p>
        </div>

        {onOpenBrandingModal && (
          <button
            onClick={onOpenBrandingModal}
            className="px-4 py-2.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 font-bold text-xs sm:text-sm rounded-xl shadow-md transition flex items-center gap-2 shrink-0 self-start md:self-center"
          >
            <Building2 className="w-4 h-4" />
            <span>Ubah Nama & Logo Sekolah</span>
          </button>
        )}
      </div>

      {/* Tabs */}
      <div className="flex border-b border-white/40 liquid-glass rounded-t-3xl overflow-x-auto text-xs sm:text-sm font-semibold p-1">
        <button
          onClick={() => setActiveTab('android')}
          className={`py-3 px-4 border-b-2 whitespace-nowrap transition flex items-center gap-2 ${
            activeTab === 'android' ? 'border-blue-900 text-blue-900 bg-blue-50/50' : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Smartphone className="w-4 h-4 text-emerald-600" />
          <span>1. Instalasi Android</span>
        </button>

        <button
          onClick={() => setActiveTab('ios')}
          className={`py-3 px-4 border-b-2 whitespace-nowrap transition flex items-center gap-2 ${
            activeTab === 'ios' ? 'border-blue-900 text-blue-900 bg-blue-50/50' : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Apple className="w-4 h-4 text-slate-800" />
          <span>2. Instalasi iPhone & iPad</span>
        </button>

        <button
          onClick={() => setActiveTab('https')}
          className={`py-3 px-4 border-b-2 whitespace-nowrap transition flex items-center gap-2 ${
            activeTab === 'https' ? 'border-blue-900 text-blue-900 bg-blue-50/50' : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Lock className="w-4 h-4 text-amber-600" />
          <span>3. HTTPS & Hosting Subdirektori</span>
        </button>

        <button
          onClick={() => setActiveTab('php_mysql')}
          className={`py-3 px-4 border-b-2 whitespace-nowrap transition flex items-center gap-2 ${
            activeTab === 'php_mysql' ? 'border-blue-900 text-blue-900 bg-blue-50/50' : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Database className="w-4 h-4 text-blue-600" />
          <span>4. Backend PHP & MySQL</span>
        </button>

        <button
          onClick={() => setActiveTab('checklist')}
          className={`py-3 px-4 border-b-2 whitespace-nowrap transition flex items-center gap-2 ${
            activeTab === 'checklist' ? 'border-blue-900 text-blue-900 bg-blue-50/50' : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>5. Checklist Uji 20 Poin</span>
        </button>
      </div>

      {/* Tab Content - Liquid Glass Card */}
      <div className="liquid-glass-card rounded-b-3xl border-t-0 p-6 sm:p-8 space-y-6">
        
        {/* TAB 1: PANDUAN ANDROID */}
        {activeTab === 'android' && (
          <div className="space-y-4">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Smartphone className="w-5 h-5 text-emerald-600" />
              <span>Panduan Instalasi PWA pada Perangkat Android</span>
            </h2>

            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-xs text-slate-700 space-y-3 leading-relaxed">
              <p className="font-bold text-slate-900 text-sm">A. Cara Otomatis (In-App Install Prompt):</p>
              <p>
                Ketika pengguna membuka portal melalui <strong>Google Chrome</strong>, <strong>Microsoft Edge</strong>, atau <strong>Samsung Internet</strong>:
              </p>
              <ol className="list-decimal list-inside space-y-1 pl-2">
                <li>Klik tombol hijau <strong>"Instal Aplikasi"</strong> di bilah atas portal.</li>
                <li>Kotak dialog sistem Android akan muncul bertuliskan <em>"Pasang aplikasi Portal Pengaduan SMKN 6 Jember?"</em>.</li>
                <li>Pilih <strong>"Pasang"</strong> (Install). Ikon resmi sekolah akan dibuat otomatis di App Drawer dan Layar Beranda.</li>
              </ol>

              <p className="font-bold text-slate-900 text-sm pt-2">B. Cara Manual melalui Menu Browser:</p>
              <ol className="list-decimal list-inside space-y-1 pl-2">
                <li>Buka menu opsi browser titik tiga (<strong>⋮</strong>) di sudut kanan atas.</li>
                <li>Pilih opsi <strong>"Tambahkan ke Layar Utama"</strong> (Add to Home screen) atau <strong>"Instal Aplikasi"</strong>.</li>
                <li>Aplikasi akan berjalan dalam mode tampilan mandiri (*standalone*) tanpa bilah penelusuran URL.</li>
              </ol>
            </div>

            <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-900">
              <strong>Manfaat di Android:</strong> Aplikasi membuka instan melalui WebAPK cache, mendukung kamera langsung, serta menerima push notification melalui Service Worker.
            </div>
          </div>
        )}

        {/* TAB 2: PANDUAN iOS (IPHONE & IPAD) */}
        {activeTab === 'ios' && (
          <div className="space-y-4">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Apple className="w-5 h-5 text-slate-900" />
              <span>Panduan Instalasi PWA pada Apple iPhone & iPad (Safari)</span>
            </h2>

            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-xs text-slate-700 space-y-3 leading-relaxed">
              <p className="font-bold text-slate-900 text-sm">Langkah demi Langkah Penambahan ke Home Screen Safari:</p>
              <p>
                Sistem operasi iOS/iPadOS tidak mengizinkan pemunculan pop-up instalasi otomatis. Pengguna dipandu melalui 3 langkah standar Apple:
              </p>
              <ol className="list-decimal list-inside space-y-2 pl-2">
                <li>Buka alamat portal sekolah menggunakan browser resmi <strong>Safari</strong> (bukan di dalam in-app browser aplikasi lain seperti Instagram/FB).</li>
                <li>Ketuk ikon <strong>Bagikan / Share</strong> (persegi dengan panah mengarah ke atas) di bagian bawah layar iPhone atau kanan atas iPad.</li>
                <li>Gulir daftar menu ke bawah dan pilih opsi <strong>"Tambahkan ke Layar Utama"</strong> (<em>Add to Home Screen</em>).</li>
                <li>Ketuk <strong>"Tambah"</strong> di pojok kanan atas. Ikon aplikasi SMKN 6 Jember beresolusi tinggi 180×180 akan disematkan di layar perangkat.</li>
              </ol>
            </div>

            <div className="p-4 bg-blue-50 border border-blue-200 rounded-xl text-xs text-blue-900 space-y-1.5">
              <p className="font-bold">Ketentuan Khusus Web Push iOS (iOS 16.4+):</p>
              <p>
                Apple mengizinkan Web Push Notification hanya jika aplikasi telah ditambahkan ke Layar Utama dan dibuka melalui ikon tersebut. Jika dibuka melalui tab biasa di Safari, Web Push dinonaktifkan oleh kebijakan keamanan Apple. Oleh karena itu, aplikasi tetap menyediakan notifikasi internal di dalam portal.
              </p>
            </div>
          </div>
        )}

        {/* TAB 3: HTTPS & SUBDIREKTORI HOSTING */}
        {activeTab === 'https' && (
          <div className="space-y-4">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Lock className="w-5 h-5 text-amber-600" />
              <span>Persyaratan HTTPS & Penempatan Subdirektori</span>
            </h2>

            <div className="text-xs text-slate-700 space-y-3 leading-relaxed">
              <p>
                Service Worker dan PWA mewajibkan koneksi terenkripsi <strong>HTTPS</strong> pada lingkungan produksi demi mencegah penyadapan (*man-in-the-middle*). Untuk pengujian lokal, browser mengizinkan domain <code>http://localhost</code> atau <code>http://127.0.0.1</code>.
              </p>

              {/* SSL Certbot Guide */}
              <div className="p-4 bg-slate-900 text-slate-200 rounded-xl font-mono text-[11px] space-y-2">
                <div className="flex items-center justify-between text-slate-400 border-b border-slate-800 pb-2">
                  <span className="flex items-center gap-1.5 font-bold"><Terminal className="w-4 h-4 text-amber-400" /> Perintah Sertifikat SSL Gratis (Certbot Let's Encrypt)</span>
                  <button 
                    onClick={() => copyToClipboard('sudo certbot --nginx -d smkn6jember.sch.id', 'certbot')}
                    className="hover:text-white flex items-center gap-1"
                  >
                    {copiedCode === 'certbot' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>Salin</span>
                  </button>
                </div>
                <p className="text-slate-400"># Untuk Web Server Nginx:</p>
                <p className="text-emerald-400">sudo certbot --nginx -d smkn6jember.sch.id</p>
                <p className="text-slate-400 mt-2"># Untuk Web Server Apache:</p>
                <p className="text-emerald-400">sudo certbot --apache -d smkn6jember.sch.id</p>
              </div>

              {/* Subdirectory Configuration */}
              <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 space-y-2">
                <p className="font-bold text-sm">Jika Dipasang pada Subdirektori (Contoh: https://smkn6jember.sch.id/pengaduan/):</p>
                <ul className="list-disc list-inside space-y-1">
                  <li>Perbarui nilai <code>start_url</code> pada <code>manifest.webmanifest</code> menjadi <code>"/pengaduan/"</code>.</li>
                  <li>Perbarui nilai <code>scope</code> menjadi <code>"/pengaduan/"</code>.</li>
                  <li>Pastikan Service Worker didaftarkan dengan <code>navigator.serviceWorker.register('/pengaduan/service-worker.js', &#123; scope: '/pengaduan/' &#125;)</code>.</li>
                  <li>Header <code>Service-Worker-Allowed: /pengaduan/</code> telah dikonfigurasi di <code>.htaccess</code>.</li>
                </ul>
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: BACKEND PHP & MYSQL */}
        {activeTab === 'php_mysql' && (
          <div className="space-y-4">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Database className="w-5 h-5 text-blue-600" />
              <span>Arsitektur PHP Native, MySQL, & WebPushService</span>
            </h2>

            <p className="text-xs text-slate-600 leading-relaxed">
              Seluruh struktur backend PHP Native dan skema MySQL telah disediakan lengkap di direktori proyek:
            </p>

            {/* File Directory Structure */}
            <div className="bg-slate-900 text-slate-200 rounded-xl p-4 font-mono text-[11px] space-y-1.5">
              <p className="text-blue-400 font-bold">Struktur Berkas Proyek SMKN 6 Jember:</p>
              <p>├── /public</p>
              <p>│   ├── manifest.webmanifest   (Konfigurasi PWA Standalone)</p>
              <p>│   ├── service-worker.js       (Cache Aman & Notifikasi Push)</p>
              <p>│   ├── offline.html            (Halaman fallback tanpa data sensitif)</p>
              <p>│   ├── .htaccess               (Pengalihan HTTPS & Cache Control)</p>
              <p>│   ├── /api</p>
              <p>│   │   ├── pengaduan.php       (Validasi upload foto biner & nomor tiket)</p>
              <p>│   │   └── subscribe.php       (Penyimpanan subscription Web Push)</p>
              <p>│   └── /assets/icons</p>
              <p>│       ├── icon-192.png, icon-512.png, apple-touch-icon.png</p>
              <p>├── /app</p>
              <p>│   ├── /Services</p>
              <p>│   │   └── WebPushService.php  (Layanan VAPID Push PHP Native)</p>
              <p>│   └── /database</p>
              <p>│       └── pengaduan_smkn6.sql (Skema MySQL 8.0 & Data Awal)</p>
            </div>

            {/* Composer Command */}
            <div className="p-3 bg-slate-100 rounded-xl border border-slate-200 text-xs">
              <p className="font-bold text-slate-900 mb-1">Instalasi Pustaka Web Push PHP (Opsional untuk Push VAPID Nyata):</p>
              <code className="text-blue-900 font-mono bg-white px-2 py-1 rounded border border-slate-300 block">
                composer require minishlink/web-push
              </code>
            </div>
          </div>
        )}

        {/* TAB 5: CHECKLIST 20 POIN */}
        {activeTab === 'checklist' && (
          <div className="space-y-4">
            <h2 className="text-base font-bold text-slate-900 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                <span>Checklist Pengujian & Verifikasi PWA (20 Poin Lengkap)</span>
              </div>
              <span className="text-xs bg-emerald-100 text-emerald-800 font-bold px-2.5 py-1 rounded-full">
                20 / 20 Siap
              </span>
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {checklistItems.map((item) => (
                <div key={item.num} className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-start gap-2.5">
                  <div className="w-5 h-5 rounded-full bg-emerald-600 text-white flex items-center justify-center font-bold text-[10px] shrink-0 mt-0.5">
                    ✓
                  </div>
                  <div className="text-xs">
                    <p className="font-bold text-slate-900">{item.num}. {item.title}</p>
                    <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

      </div>

    </div>
  );
};
