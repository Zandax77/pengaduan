import React, { useState, useRef } from 'react';
import { 
  Building2, 
  Upload, 
  RotateCcw, 
  Save, 
  Check, 
  Sparkles, 
  Shield, 
  Image as ImageIcon,
  MapPin,
  Phone,
  Mail,
  X
} from 'lucide-react';
import { SchoolBranding } from '../types/pengaduan';
import { DEFAULT_BRANDING } from '../data/mockData';

interface AdminBrandingModalProps {
  isOpen: boolean;
  onClose: () => void;
  branding: SchoolBranding;
  onSaveBranding: (newBranding: SchoolBranding) => void;
}

export const AdminBrandingModal: React.FC<AdminBrandingModalProps> = ({
  isOpen,
  onClose,
  branding,
  onSaveBranding
}) => {
  const [namaSekolah, setNamaSekolah] = useState(branding.namaSekolah);
  const [namaSingkat, setNamaSingkat] = useState(branding.namaSingkat);
  const [slogan, setSlogan] = useState(branding.slogan);
  const [namaKepalaSekolah, setNamaKepalaSekolah] = useState(branding.namaKepalaSekolah || '');
  const [logoUrl, setLogoUrl] = useState(branding.logoUrl);
  const [alamat, setAlamat] = useState(branding.alamat);
  const [kontakTelepon, setKontakTelepon] = useState(branding.kontakTelepon);
  const [email, setEmail] = useState(branding.email);
  const [savedAlert, setSavedAlert] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  if (!isOpen) return null;

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      if (event.target?.result) {
        setLogoUrl(event.target.result as string);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleResetToDefault = () => {
    setNamaSekolah(DEFAULT_BRANDING.namaSekolah);
    setNamaSingkat(DEFAULT_BRANDING.namaSingkat);
    setSlogan(DEFAULT_BRANDING.slogan);
    setNamaKepalaSekolah(DEFAULT_BRANDING.namaKepalaSekolah || '');
    setLogoUrl(DEFAULT_BRANDING.logoUrl);
    setAlamat(DEFAULT_BRANDING.alamat);
    setKontakTelepon(DEFAULT_BRANDING.kontakTelepon);
    setEmail(DEFAULT_BRANDING.email);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveBranding({
      namaSekolah: namaSekolah.trim() || DEFAULT_BRANDING.namaSekolah,
      namaSingkat: namaSingkat.trim() || DEFAULT_BRANDING.namaSingkat,
      slogan: slogan.trim() || DEFAULT_BRANDING.slogan,
      namaKepalaSekolah: namaKepalaSekolah.trim(),
      logoUrl: logoUrl || DEFAULT_BRANDING.logoUrl,
      alamat: alamat.trim(),
      kontakTelepon: kontakTelepon.trim(),
      email: email.trim(),
    });
    setSavedAlert(true);
    setTimeout(() => {
      setSavedAlert(false);
      onClose();
    }, 1200);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-md p-4 overflow-y-auto animate-fade-in">
      <div className="relative w-full max-w-2xl liquid-glass-card rounded-3xl shadow-2xl border border-white/80 overflow-hidden my-6">
        
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 p-5 text-white flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/10 p-2 flex items-center justify-center border border-white/20">
              <Building2 className="w-5 h-5 text-amber-400" />
            </div>
            <div>
              <h3 className="text-base font-bold">Kustomisasi Nama & Logo Sekolah</h3>
              <p className="text-xs text-blue-200">Pengaturan Identitas Visual Portal (Khusus Administrator)</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-1 text-white/70 hover:text-white rounded-lg hover:bg-white/10"
            aria-label="Tutup"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Live Header Preview */}
        <div className="bg-slate-100 p-4 border-b border-slate-200">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-2">
            Pratinjau Langsung Header Aplikasi:
          </span>
          <div className="bg-white p-3.5 rounded-xl border border-slate-300 shadow-2xs flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 flex items-center justify-center p-0.5 shadow-sm overflow-hidden">
              <img src={logoUrl} alt="Logo Sekolah" className="w-full h-full object-contain" />
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-sm sm:text-base text-slate-900 tracking-tight leading-none">
                  {namaSingkat || 'NAMA SEKOLAH'}
                </span>
                <span className="text-[10px] font-bold uppercase tracking-wider bg-blue-100 text-blue-800 px-1.5 py-0.2 rounded">
                  PWA Ready
                </span>
              </div>
              <p className="text-xs text-slate-500 font-medium mt-0.5">
                {slogan || 'Portal Pengaduan'}
              </p>
            </div>
          </div>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSave} className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
          
          {/* Logo Selector */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-2">
              Logo Sekolah
            </label>
            <div className="flex flex-col sm:flex-row items-center gap-4 p-4 bg-slate-50 rounded-xl border border-slate-200">
              <div className="w-16 h-16 rounded-xl bg-white p-2 border border-slate-300 flex items-center justify-center shadow-2xs shrink-0">
                <img src={logoUrl} alt="Logo" className="w-full h-full object-contain" />
              </div>

              <div className="flex-1 space-y-2 text-center sm:text-left">
                <p className="text-xs text-slate-600">
                  Unggah berkas logo sekolah baru (SVG, PNG, atau JPG). Berkas akan otomatis disimpan secara lokal.
                </p>
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleLogoUpload}
                    accept="image/*"
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="px-3 py-1.5 bg-blue-900 hover:bg-blue-800 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow-2xs transition"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Unggah Berkas Logo</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setLogoUrl('/logo.png')}
                    className="px-3 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-lg text-xs font-semibold transition"
                  >
                    Gunakan Logo Default SMKN 6
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* School Name & Short Name */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Nama Lengkap Sekolah
              </label>
              <input
                type="text"
                value={namaSekolah}
                onChange={(e) => setNamaSekolah(e.target.value)}
                placeholder="Contoh: SMK Negeri 6 Jember"
                required
                className="w-full text-xs sm:text-sm bg-slate-50 border border-slate-300 rounded-xl p-2.5 focus:bg-white focus:ring-2 focus:ring-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Nama Singkat / Brand Header
              </label>
              <input
                type="text"
                value={namaSingkat}
                onChange={(e) => setNamaSingkat(e.target.value)}
                placeholder="Contoh: SMKN 6 JEMBER"
                required
                className="w-full text-xs sm:text-sm bg-slate-50 border border-slate-300 rounded-xl p-2.5 focus:bg-white focus:ring-2 focus:ring-blue-600 focus:outline-none"
              />
            </div>
          </div>

          {/* Slogan & Nama Kepala Sekolah */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Slogan / Subtitle Portal
              </label>
              <input
                type="text"
                value={slogan}
                onChange={(e) => setSlogan(e.target.value)}
                placeholder="Contoh: Portal Pengaduan & Layanan Aspirasi Terpadu"
                className="w-full text-xs sm:text-sm bg-slate-50 border border-slate-300 rounded-xl p-2.5 focus:bg-white focus:ring-2 focus:ring-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Nama Kepala Sekolah
              </label>
              <input
                type="text"
                value={namaKepalaSekolah}
                onChange={(e) => setNamaKepalaSekolah(e.target.value)}
                placeholder="Contoh: Dra. Wiwik Suprihatin, M.Pd."
                className="w-full text-xs sm:text-sm bg-slate-50 border border-slate-300 rounded-xl p-2.5 focus:bg-white focus:ring-2 focus:ring-blue-600 focus:outline-none"
              />
            </div>
          </div>

          {/* Address, Phone, Email */}
          <div className="space-y-3 pt-2 border-t border-slate-200">
            <span className="text-xs font-bold text-slate-700 block">
              Kontak & Informasi Sekolah
            </span>

            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Alamat Sekolah
              </label>
              <input
                type="text"
                value={alamat}
                onChange={(e) => setAlamat(e.target.value)}
                placeholder="Jl. PB Sudirman No. 110, Jember"
                className="w-full text-xs bg-slate-50 border border-slate-300 rounded-lg p-2 focus:bg-white focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Telepon / WhatsApp Pengaduan
                </label>
                <input
                  type="text"
                  value={kontakTelepon}
                  onChange={(e) => setKontakTelepon(e.target.value)}
                  placeholder="(0331) 487535 / 0812-..."
                  className="w-full text-xs bg-slate-50 border border-slate-300 rounded-lg p-2 focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Email Resmi
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="pengaduan@smkn6jember.sch.id"
                  className="w-full text-xs bg-slate-50 border border-slate-300 rounded-lg p-2 focus:bg-white focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="pt-4 border-t border-slate-200 flex items-center justify-between">
            <button
              type="button"
              onClick={handleResetToDefault}
              className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Default</span>
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-semibold rounded-lg transition"
              >
                Batal
              </button>

              <button
                type="submit"
                className="px-5 py-2 bg-blue-900 hover:bg-blue-800 text-white text-xs font-bold rounded-lg shadow-sm transition flex items-center gap-1.5"
              >
                {savedAlert ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-400" />
                    <span>Tersimpan!</span>
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    <span>Simpan Perubahan</span>
                  </>
                )}
              </button>
            </div>
          </div>

        </form>

      </div>
    </div>
  );
};
