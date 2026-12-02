import React, { useState } from 'react';
import { 
  X, 
  Smartphone, 
  Download, 
  Share, 
  PlusSquare, 
  CheckCircle2, 
  ShieldCheck, 
  Sparkles, 
  ExternalLink,
  Info,
  Apple
} from 'lucide-react';

interface PWAInstallModalProps {
  isOpen: boolean;
  onClose: () => void;
  isInstallable: boolean;
  isInstalled: boolean;
  isIOS: boolean;
  onInstall: () => Promise<boolean>;
  swRegistered: boolean;
}

export const PWAInstallModal: React.FC<PWAInstallModalProps> = ({
  isOpen,
  onClose,
  isInstallable,
  isInstalled,
  isIOS,
  onInstall,
  swRegistered
}) => {
  const [activeTab, setActiveTab] = useState<'android' | 'ios' | 'info'>(isIOS ? 'ios' : 'android');
  const [installing, setInstalling] = useState(false);
  const [installSuccess, setInstallSuccess] = useState(false);

  if (!isOpen) return null;

  const handleInstallClick = async () => {
    setInstalling(true);
    const success = await onInstall();
    setInstalling(false);
    if (success) {
      setInstallSuccess(true);
      setTimeout(() => {
        onClose();
      }, 2000);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-md p-4 overflow-y-auto animate-fade-in">
      <div className="relative w-full max-w-lg liquid-glass-card rounded-3xl shadow-2xl border border-white/80 overflow-hidden my-6">
        
        {/* Header with SMKN 6 Branding */}
        <div className="bg-gradient-to-r from-blue-900 via-blue-800 to-indigo-900 p-5 text-white flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-white p-0.5 border border-white/40 shadow-sm flex items-center justify-center overflow-hidden">
              <img src="/logo.png" alt="SMKN 6 Jember" className="w-full h-full object-contain" />
            </div>
            <div>
              <h3 className="text-lg font-bold leading-tight">Instal Portal Pengaduan SMKN 6</h3>
              <p className="text-xs text-blue-200">Aplikasi PWA Resmi Android, iPhone, iPad & Desktop</p>
            </div>
          </div>
          <button 
            onClick={onClose} 
            className="text-white/80 hover:text-white p-1 rounded-lg hover:bg-white/10 transition"
            aria-label="Tutup"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Platform Selector Tabs */}
        <div className="flex border-b border-slate-200 bg-slate-50 text-xs sm:text-sm font-semibold">
          <button
            onClick={() => setActiveTab('android')}
            className={`flex-1 py-3 px-2 text-center border-b-2 transition flex items-center justify-center gap-1.5 ${
              activeTab === 'android'
                ? 'border-blue-900 text-blue-900 bg-white'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Smartphone className="w-4 h-4 text-emerald-600" />
            <span>Android / Chrome</span>
          </button>

          <button
            onClick={() => setActiveTab('ios')}
            className={`flex-1 py-3 px-2 text-center border-b-2 transition flex items-center justify-center gap-1.5 ${
              activeTab === 'ios'
                ? 'border-blue-900 text-blue-900 bg-white'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Apple className="w-4 h-4 text-slate-800" />
            <span>iPhone / iPad (iOS)</span>
          </button>

          <button
            onClick={() => setActiveTab('info')}
            className={`py-3 px-3 text-center border-b-2 transition flex items-center justify-center gap-1.5 ${
              activeTab === 'info'
                ? 'border-blue-900 text-blue-900 bg-white'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Info className="w-4 h-4 text-blue-600" />
            <span className="hidden sm:inline">Status PWA</span>
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">

          {/* TAB 1: ANDROID / CHROME */}
          {activeTab === 'android' && (
            <div className="space-y-4">
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3.5 flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <div className="text-xs text-emerald-900 leading-relaxed">
                  <p className="font-bold">Keunggulan PWA di Android:</p>
                  <p>Membuka portal langsung tanpa bar browser, hemat memori ponsel, dapat dibuka offline untuk melihat panduan, dan menerima notifikasi status pengaduan.</p>
                </div>
              </div>

              {isInstalled ? (
                <div className="text-center py-4 bg-slate-50 rounded-xl border border-slate-200">
                  <ShieldCheck className="w-10 h-10 text-emerald-600 mx-auto mb-2" />
                  <p className="font-bold text-sm text-slate-900">Aplikasi Sudah Terpasang!</p>
                  <p className="text-xs text-slate-500 mt-1">Anda sedang menjalankan portal dalam mode aplikasi standalone di layar utama.</p>
                </div>
              ) : isInstallable ? (
                <div className="space-y-3">
                  <p className="text-xs text-slate-600">
                    Klik tombol di bawah untuk menambahkan ikon Portal Pengaduan SMKN 6 Jember langsung ke layar utama Android Anda:
                  </p>
                  <button
                    onClick={handleInstallClick}
                    disabled={installing}
                    className="w-full py-3 px-4 bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-700 hover:to-teal-800 text-white rounded-xl font-bold text-sm shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    <Download className="w-5 h-5" />
                    <span>{installing ? 'Memproses Instalasi...' : 'Pasang Aplikasi Sekarang'}</span>
                  </button>
                  {installSuccess && (
                    <p className="text-xs text-center text-emerald-600 font-semibold">
                      Permintaan instalasi disetujui! Ikon aplikasi telah ditambahkan ke layar ponsel Anda.
                    </p>
                  )}
                </div>
              ) : (
                <div className="space-y-3 bg-slate-50 p-4 rounded-xl border border-slate-200 text-xs text-slate-700">
                  <p className="font-bold text-slate-900 text-sm">Panduan Instalasi Manual (Chrome Android):</p>
                  <ol className="list-decimal list-inside space-y-2 leading-relaxed">
                    <li>Buka menu titik tiga (<strong>⋮</strong>) di pojok kanan atas browser Google Chrome.</li>
                    <li>Pilih menu <strong>"Tambahkan ke Layar Utama"</strong> atau <strong>"Instal Aplikasi"</strong>.</li>
                    <li>Konfirmasi dengan memilih <strong>"Instal"</strong>. Ikon resmi SMKN 6 Jember akan muncul di daftar aplikasi smartphone Anda.</li>
                  </ol>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: iOS SAFARI (IPHONE & IPAD) */}
          {activeTab === 'ios' && (
            <div className="space-y-4">
              <div className="bg-blue-50 border border-blue-200 rounded-xl p-3.5 flex items-start gap-3">
                <Info className="w-5 h-5 text-blue-700 shrink-0 mt-0.5" />
                <div className="text-xs text-blue-900 leading-relaxed">
                  <p className="font-bold">Panduan Khusus Apple iPhone & iPad:</p>
                  <p>Browser Safari iOS tidak menggunakan pop-up otomatis. Ikuti 3 langkah mudah berikut untuk menambahkan aplikasi ke Layar Utama (*Home Screen*):</p>
                </div>
              </div>

              {/* Step by step visual cards */}
              <div className="space-y-3">
                {/* Step 1 */}
                <div className="flex items-start gap-3 p-3 bg-slate-50 border border-slate-200 rounded-xl">
                  <div className="w-7 h-7 rounded-full bg-blue-900 text-white flex items-center justify-center font-bold text-xs shrink-0">
                    1
                  </div>
                  <div className="text-xs text-slate-700">
                    <p className="font-bold text-slate-900 flex items-center gap-1.5">
                      Buka Safari & Ketuk Tombol Bagikan
                      <Share className="w-4 h-4 text-blue-600 inline" />
                    </p>
                    <p className="mt-0.5 text-slate-600">
                      Pastikan Anda membuka portal melalui browser Safari. Di bilah bawah layar iPhone (atau atas pada iPad), ketuk ikon <strong>Bagikan (Share)</strong>.
                    </p>
                  </div>
                </div>

                {/* Step 2 */}
                <div className="flex items-start gap-3 p-3 bg-slate-50 border border-slate-200 rounded-xl">
                  <div className="w-7 h-7 rounded-full bg-blue-900 text-white flex items-center justify-center font-bold text-xs shrink-0">
                    2
                  </div>
                  <div className="text-xs text-slate-700">
                    <p className="font-bold text-slate-900 flex items-center gap-1.5">
                      Pilih "Tambahkan ke Layar Utama"
                      <PlusSquare className="w-4 h-4 text-emerald-600 inline" />
                    </p>
                    <p className="mt-0.5 text-slate-600">
                      Gulir ke bawah pada lembar pilihan Safari, lalu pilih menu bertanda plus bertuliskan <strong>"Tambahkan ke Layar Utama"</strong> (atau <em>"Add to Home Screen"</em>).
                    </p>
                  </div>
                </div>

                {/* Step 3 */}
                <div className="flex items-start gap-3 p-3 bg-slate-50 border border-slate-200 rounded-xl">
                  <div className="w-7 h-7 rounded-full bg-blue-900 text-white flex items-center justify-center font-bold text-xs shrink-0">
                    3
                  </div>
                  <div className="text-xs text-slate-700">
                    <p className="font-bold text-slate-900">
                      Konfirmasi dengan Menekan "Tambah"
                    </p>
                    <p className="mt-0.5 text-slate-600">
                      Ketuk tombol <strong>"Tambah"</strong> di pojok kanan atas. Ikon resmi SMKN 6 Jember akan langsung siap diakses mandiri tanpa antarmuka Safari.
                    </p>
                  </div>
                </div>
              </div>

              {/* iOS Web Push Note */}
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-[11px] text-amber-900 leading-normal">
                <strong>Catatan Web Push iOS:</strong> Pada iOS 16.4+, notifikasi push baru dapat diaktifkan setelah aplikasi ditambahkan ke Home Screen dan dibuka melalui ikon tersebut.
              </div>
            </div>
          )}

          {/* TAB 3: STATUS PWA TEKNIS */}
          {activeTab === 'info' && (
            <div className="space-y-3 text-xs">
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                <p className="font-bold text-slate-900 text-sm">Status Kesiapan PWA SMKN 6:</p>
                <div className="flex items-center justify-between py-1 border-b border-slate-200">
                  <span className="text-slate-600">Web App Manifest</span>
                  <span className="font-bold text-emerald-700 flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> /manifest.webmanifest Valid
                  </span>
                </div>
                <div className="flex items-center justify-between py-1 border-b border-slate-200">
                  <span className="text-slate-600">Service Worker</span>
                  <span className={`font-bold flex items-center gap-1 ${swRegistered ? 'text-emerald-700' : 'text-amber-700'}`}>
                    <CheckCircle2 className="w-3.5 h-3.5" /> {swRegistered ? 'Terdaftar & Aktif' : 'Siap Terpasang'}
                  </span>
                </div>
                <div className="flex items-center justify-between py-1 border-b border-slate-200">
                  <span className="text-slate-600">Ikon Android (192 & 512px)</span>
                  <span className="font-bold text-emerald-700 flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Siap (PNG Maskable)
                  </span>
                </div>
                <div className="flex items-center justify-between py-1 border-b border-slate-200">
                  <span className="text-slate-600">Apple Touch Icon (iOS 180px)</span>
                  <span className="font-bold text-emerald-700 flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Siap (apple-touch-icon.png)
                  </span>
                </div>
                <div className="flex items-center justify-between py-1">
                  <span className="text-slate-600">Mode Tampilan Saat Ini</span>
                  <span className="font-bold text-blue-900">
                    {isInstalled ? 'Standalone App' : 'Browser Viewport'}
                  </span>
                </div>
              </div>

              <div className="bg-slate-100 p-3 rounded-xl text-slate-600 leading-relaxed">
                Aplikasi ini mendukung instalasi lintas sistem operasi: Android 8+, iOS 14+, iPadOS, Windows 10/11, macOS, dan Linux.
              </div>
            </div>
          )}

        </div>

        {/* Footer */}
        <div className="bg-slate-50 px-6 py-3 border-t border-slate-200 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-semibold rounded-lg transition"
          >
            Tutup
          </button>
        </div>

      </div>
    </div>
  );
};
