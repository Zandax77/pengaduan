import React, { useState } from 'react';
import { 
  Shield, 
  Smartphone, 
  Download, 
  Bell, 
  WifiOff, 
  Menu, 
  X, 
  FileText, 
  Search, 
  LayoutDashboard, 
  HelpCircle,
  UserCheck,
  LogIn,
  LogOut,
  Building2,
  Lock,
  Volume2,
  VolumeX,
  Bot,
  BookOpen
} from 'lucide-react';
import { UserSession, SchoolBranding } from '../types/pengaduan';

interface NavbarProps {
  activeTab: 'form' | 'tracking' | 'dashboard' | 'guide' | 'kepsek-ai';
  setActiveTab: (tab: 'form' | 'tracking' | 'dashboard' | 'guide' | 'kepsek-ai') => void;
  currentUser: UserSession;
  branding: SchoolBranding;
  isOnline: boolean;
  isInstallable: boolean;
  isInstalled: boolean;
  isIOS: boolean;
  onOpenInstallModal: () => void;
  onOpenNotifications: () => void;
  onOpenLoginModal: () => void;
  onOpenBrandingModal: () => void;
  onOpenUserManagement: () => void;
  onLogout: () => void;
  unreadCount: number;
  soundEnabled: boolean;
  onToggleSound: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  currentUser,
  branding,
  isOnline,
  isInstallable,
  isInstalled,
  isIOS,
  onOpenInstallModal,
  onOpenNotifications,
  onOpenLoginModal,
  onOpenBrandingModal,
  onOpenUserManagement,
  onLogout,
  unreadCount,
  soundEnabled,
  onToggleSound
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);

  const isOfficerOrAdmin = currentUser.role !== 'pelapor';
  const isAdmin = currentUser.role === 'admin';

  return (
    <>
      {/* Offline Status Warning Banner */}
      {!isOnline && (
        <div className="bg-amber-500/90 backdrop-blur-md text-white text-xs sm:text-sm font-medium py-1.5 px-4 text-center flex items-center justify-center gap-2 shadow-inner border-b border-amber-400/40">
          <WifiOff className="w-4 h-4 animate-pulse" />
          <span>Mode Offline aktif. Pengiriman formulir baru & pembaruan status membutuhkan koneksi internet.</span>
        </div>
      )}

      {/* Main Top Header - Apple Liquid Glass Style */}
      <header className="fixed top-0 left-0 right-0 z-50 liquid-glass border-b border-white/60 shadow-xs transition-all duration-300" style={{ backdropFilter: 'blur(10px)' }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            
            {/* School Brand & Logo (Customizable by Admin) */}
            <div 
              className="flex items-center gap-3 cursor-pointer group"
              onClick={() => setActiveTab('form')}
            >
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-blue-900 via-indigo-900 to-blue-700 flex items-center justify-center shadow-md shadow-blue-900/20 text-white p-1.5 overflow-hidden border border-white/40 group-hover:scale-105 transition-all duration-300">
                <img 
                  src={branding.logoUrl} 
                  alt={branding.namaSekolah} 
                  className="w-full h-full object-contain"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                  }}
                />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-extrabold text-base sm:text-lg text-slate-900 tracking-tight leading-tight">
                    {branding.namaSingkat}
                  </span>
                  <span className="hidden sm:inline-block px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider bg-blue-600/10 text-blue-900 border border-blue-600/20 rounded-full backdrop-blur-xs">
                    PWA Glass
                  </span>
                </div>
                <p className="text-xs text-slate-500 font-medium hidden sm:block truncate max-w-xs md:max-w-md">
                  {branding.slogan}
                </p>
              </div>
            </div>

            {/* Desktop Navigation Links (Restricted based on Roles) */}
            <nav className="hidden md:flex items-center gap-1.5 p-1 bg-white/40 border border-white/60 rounded-2xl backdrop-blur-md shadow-2xs">
              {/* 1. Formulir Buat Pengaduan (Tampilan Publik / Pelapor) */}
              <button
                onClick={() => setActiveTab('form')}
                className={`px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-semibold transition-all flex items-center gap-1.5 ${
                  activeTab === 'form'
                    ? 'bg-blue-900 text-white shadow-sm border border-blue-800'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
                }`}
              >
                <FileText className="w-4 h-4" />
                <span>Buat Pengaduan</span>
              </button>

              {/* 2. Lacak Tiket (Tampilan Publik / Pelapor) */}
              <button
                onClick={() => setActiveTab('tracking')}
                className={`px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-semibold transition-all flex items-center gap-1.5 ${
                  activeTab === 'tracking'
                    ? 'bg-blue-900 text-white shadow-sm border border-blue-800'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
                }`}
              >
                <Search className="w-4 h-4" />
                <span>Lacak Tiket</span>
              </button>

              {/* Pamflet Panduan Sisi Klien */}
              <a
                href="/pamflet-klien.html"
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1.5 rounded-xl text-xs sm:text-sm font-semibold transition-all flex items-center gap-1.5 text-slate-600 hover:text-blue-900 hover:bg-white/60"
                title="Buka Pamflet Panduan Penggunaan untuk Siswa & Masyarakat"
              >
                <BookOpen className="w-4 h-4 text-emerald-600" />
                <span>Pamflet Panduan</span>
              </a>

              {/* 3. Dashboard Petugas (Hanya terbuka jika akun Petugas / Kepsek / Admin) */}
              {isOfficerOrAdmin && (
                <button
                  onClick={() => setActiveTab('dashboard')}
                  className={`px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-semibold transition-all flex items-center gap-1.5 ${
                    activeTab === 'dashboard'
                      ? 'bg-blue-900 text-white shadow-sm border border-blue-800'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
                  }`}
                >
                  <LayoutDashboard className="w-4 h-4" />
                  <span>Dashboard Petugas</span>
                  {currentUser.role === 'kepala_sekolah' && (
                    <span className="text-[10px] bg-amber-500 text-white px-1.5 py-0.2 rounded-full font-bold">
                      Kepsek
                    </span>
                  )}
                </button>
              )}

              {/* 3b. Asisten AI Eksekutif Kepsek (Khusus Kepala Sekolah & Admin) */}
              {(currentUser.role === 'kepala_sekolah' || isAdmin) && (
                <button
                  onClick={() => setActiveTab('kepsek-ai')}
                  className={`px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-semibold transition-all flex items-center gap-1.5 ${
                    activeTab === 'kepsek-ai'
                      ? 'bg-gradient-to-r from-amber-600 to-indigo-900 text-white shadow-sm border border-amber-500/50'
                      : 'text-amber-950 hover:text-amber-900 bg-amber-50/70 hover:bg-amber-100/90 border border-amber-200/60'
                  }`}
                  title="Konsultasi Strategis Asisten AI Kepala Sekolah (Gemini)"
                >
                  <Bot className="w-4 h-4 text-amber-500" />
                  <span>AI Kepsek</span>
                  <span className="text-[9px] bg-amber-500 text-white font-extrabold px-1.5 py-0.2 rounded-full uppercase shadow-2xs">
                    Gemini
                  </span>
                </button>
              )}

              {/* 4. Panduan PWA & PHP (Khusus Admin Sekolah) */}
              {isAdmin && (
                <button
                  onClick={() => setActiveTab('guide')}
                  className={`px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-semibold transition-all flex items-center gap-1.5 ${
                    activeTab === 'guide'
                      ? 'bg-blue-900 text-white shadow-sm border border-blue-800'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
                  }`}
                >
                  <HelpCircle className="w-4 h-4 text-amber-500" />
                  <span>Panduan PWA & PHP</span>
                  <span className="text-[9px] bg-amber-100 text-amber-800 font-bold px-1 rounded-full uppercase">
                    Admin
                  </span>
                </button>
              )}
            </nav>

            {/* Right Side: Audio Toggle, Install PWA, Notifications, Login / User Profile */}
            <div className="flex items-center gap-2">
              
              {/* Apple Sound Effects Toggle */}
              <button
                onClick={onToggleSound}
                className={`p-2 rounded-xl transition-all border ${
                  soundEnabled
                    ? 'bg-blue-50/80 text-blue-900 border-blue-200/80 shadow-2xs'
                    : 'bg-white/50 text-slate-400 border-white/60 hover:bg-white/80'
                }`}
                title={soundEnabled ? 'Efek Suara Aktif (Apple Glass Chime)' : 'Efek Suara Dibisukan'}
              >
                {soundEnabled ? <Volume2 className="w-4 h-4 text-blue-700" /> : <VolumeX className="w-4 h-4 text-slate-400" />}
              </button>

              {/* Install PWA Button (Hides when already running standalone) */}
              {!isInstalled && (
                <button
                  onClick={onOpenInstallModal}
                  className="flex items-center gap-1.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white text-xs sm:text-sm font-semibold px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-xl shadow-sm hover:shadow-md transition-all active:scale-95 border border-white/20"
                  title="Pasang aplikasi ke layar ponsel Anda"
                >
                  <Download className="w-4 h-4" />
                  <span className="hidden sm:inline">
                    {isIOS ? 'Pasang di iOS' : 'Instal Aplikasi'}
                  </span>
                  <span className="sm:hidden">Instal</span>
                </button>
              )}

              {/* Notification Bell */}
              <button
                onClick={onOpenNotifications}
                className="relative p-2 text-slate-600 hover:text-slate-900 hover:bg-white/80 rounded-xl transition border border-transparent hover:border-white/60"
                aria-label="Pemberitahuan"
                title="Pemberitahuan"
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-4 h-4 bg-red-600 text-white text-[10px] font-bold rounded-full flex items-center justify-center animate-pulse shadow-sm">
                    {unreadCount}
                  </span>
                )}
              </button>

              {/* IF NOT LOGGED IN: Simple "Masuk Petugas" Button */}
              {!isOfficerOrAdmin ? (
                <button
                  onClick={onOpenLoginModal}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-white/70 hover:bg-white/95 text-slate-800 text-xs font-semibold rounded-xl border border-slate-200/80 shadow-2xs backdrop-blur-xs transition"
                  title="Masuk untuk Petugas atau Administrator Sekolah"
                >
                  <Lock className="w-3.5 h-3.5 text-blue-900" />
                  <span>Masuk Petugas</span>
                </button>
              ) : (
                /* IF LOGGED IN AS OFFICER/ADMIN/KEPSEK: Profile Menu */
                <div className="relative">
                  <button
                    onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                    className="flex items-center gap-2 px-3 py-1.5 bg-blue-50/80 border border-blue-200/70 rounded-xl hover:bg-blue-100/80 text-xs font-medium text-blue-950 shadow-2xs backdrop-blur-xs transition"
                    title="Menu Akun Terautentikasi"
                  >
                    <UserCheck className="w-4 h-4 text-blue-700" />
                    <div className="text-left hidden lg:block">
                      <p className="font-bold leading-none truncate max-w-[120px]">
                        {currentUser.namaLengkap.split(' ')[0]}
                      </p>
                    </div>
                    <span className="text-[10px] bg-blue-900 text-white px-2 py-0.5 rounded-full uppercase font-bold shadow-2xs">
                      {currentUser.role === 'admin' ? 'Admin' : currentUser.role === 'kepala_sekolah' ? 'Kepsek' : 'Petugas'}
                    </span>
                  </button>

                  {/* Dropdown Menu - Liquid Glass Style */}
                  {userDropdownOpen && (
                    <div 
                      className="absolute right-0 mt-2 w-64 liquid-glass-card rounded-2xl py-2 z-50 text-xs animate-scale-up"
                      onClick={() => setUserDropdownOpen(false)}
                    >
                      <div className="px-3.5 py-2 border-b border-slate-200/60">
                        <p className="font-bold text-slate-900">{currentUser.namaLengkap}</p>
                        <p className="text-[11px] text-slate-500 capitalize">
                          Peran: {currentUser.role} {currentUser.bidang ? `• ${currentUser.bidang}` : ''}
                        </p>
                      </div>

                      {/* Admin Specific Action: Kustomisasi Nama & Logo Sekolah */}
                      {isAdmin && (
                        <button
                          onClick={onOpenBrandingModal}
                          className="w-full text-left px-3.5 py-2.5 flex items-center gap-2 hover:bg-amber-50/80 text-amber-900 font-semibold border-b border-slate-200/60 transition"
                        >
                          <Building2 className="w-4 h-4 text-amber-600" />
                          <span>Ubah Nama & Logo Sekolah</span>
                        </button>
                      )}

                      {isAdmin && (
                        <button onClick={onOpenUserManagement} className="w-full text-left px-3.5 py-2.5 flex items-center gap-2 hover:bg-blue-50/80 text-blue-900 font-semibold border-b border-slate-200/60 transition">
                          <UserCheck className="w-4 h-4" /><span>Manajemen Pengguna</span>
                        </button>
                      )}

                      {/* Logout Action */}
                      <button
                        onClick={onLogout}
                        className="w-full text-left px-3.5 py-2.5 flex items-center gap-2 hover:bg-red-50/80 text-red-700 font-medium transition"
                      >
                        <LogOut className="w-4 h-4" />
                        <span>Keluar / Mode Pelapor Publik</span>
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Mobile Hamburger */}
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="md:hidden p-2 text-slate-600 hover:text-slate-900 rounded-xl hover:bg-white/60"
                aria-label="Menu"
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-white/60 liquid-glass px-4 pt-2 pb-4 space-y-1 shadow-lg">
            <button
              onClick={() => { setActiveTab('form'); setMobileMenuOpen(false); }}
              className={`w-full text-left px-3 py-2.5 rounded-xl text-sm font-medium flex items-center gap-2.5 ${
                activeTab === 'form' ? 'bg-blue-900 text-white font-bold' : 'text-slate-700 hover:bg-white/60'
              }`}
            >
              <FileText className="w-4 h-4" />
              <span>Buat Pengaduan</span>
            </button>

            <button
              onClick={() => { setActiveTab('tracking'); setMobileMenuOpen(false); }}
              className={`w-full text-left px-3 py-2.5 rounded-xl text-sm font-medium flex items-center gap-2.5 ${
                activeTab === 'tracking' ? 'bg-blue-900 text-white font-bold' : 'text-slate-700 hover:bg-white/60'
              }`}
            >
              <Search className="w-4 h-4" />
              <span>Lacak Tiket Pengaduan</span>
            </button>

            {/* Pamflet Panduan Sisi Klien */}
            <a
              href="/pamflet-klien.html"
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setMobileMenuOpen(false)}
              className="w-full text-left px-3 py-2.5 rounded-xl text-sm font-medium flex items-center gap-2.5 text-slate-700 hover:bg-white/60"
            >
              <BookOpen className="w-4 h-4 text-emerald-600" />
              <span>Pamflet Panduan (Klien)</span>
            </a>

            {/* Dashboard: only if logged in as officer/admin */}
            {isOfficerOrAdmin && (
              <button
                onClick={() => { setActiveTab('dashboard'); setMobileMenuOpen(false); }}
                className={`w-full text-left px-3 py-2.5 rounded-xl text-sm font-medium flex items-center gap-2.5 ${
                  activeTab === 'dashboard' ? 'bg-blue-900 text-white font-bold' : 'text-slate-700 hover:bg-white/60'
                }`}
              >
                <LayoutDashboard className="w-4 h-4" />
                <span>Dashboard Petugas</span>
              </button>
            )}

            {/* Asisten AI Kepsek (Mobile Drawer) */}
            {(currentUser.role === 'kepala_sekolah' || isAdmin) && (
              <button
                onClick={() => { setActiveTab('kepsek-ai'); setMobileMenuOpen(false); }}
                className={`w-full text-left px-3 py-2.5 rounded-xl text-sm font-medium flex items-center gap-2.5 ${
                  activeTab === 'kepsek-ai'
                    ? 'bg-gradient-to-r from-amber-600 to-indigo-900 text-white font-bold'
                    : 'text-amber-900 bg-amber-50/70 hover:bg-amber-100/90'
                }`}
              >
                <Bot className="w-4 h-4 text-amber-500" />
                <span>Asisten AI Kepsek (Gemini)</span>
              </button>
            )}

            {/* Guide: only if admin */}
            {isAdmin && (
              <button
                onClick={() => { setActiveTab('guide'); setMobileMenuOpen(false); }}
                className={`w-full text-left px-3 py-2.5 rounded-xl text-sm font-medium flex items-center gap-2.5 ${
                  activeTab === 'guide' ? 'bg-blue-900 text-white font-bold' : 'text-slate-700 hover:bg-white/60'
                }`}
              >
                <HelpCircle className="w-4 h-4 text-amber-500" />
                <span>Panduan PWA & PHP (Admin)</span>
              </button>
            )}

            {/* Sound Toggle in Mobile Menu */}
            <button
              onClick={onToggleSound}
              className="w-full text-left px-3 py-2.5 rounded-xl text-sm font-medium flex items-center justify-between text-slate-700 hover:bg-white/60"
            >
              <span className="flex items-center gap-2">
                {soundEnabled ? <Volume2 className="w-4 h-4 text-blue-700" /> : <VolumeX className="w-4 h-4 text-slate-400" />}
                <span>Efek Suara Apple Glass</span>
              </span>
              <span className="text-xs font-bold text-blue-900">{soundEnabled ? 'Aktif' : 'Bisu'}</span>
            </button>

            {/* Mobile Login / Logout Button */}
            {!isOfficerOrAdmin ? (
              <button
                onClick={() => { onOpenLoginModal(); setMobileMenuOpen(false); }}
                className="w-full text-left px-3 py-2.5 rounded-xl text-sm font-bold flex items-center gap-2.5 bg-blue-50/80 text-blue-900 border border-blue-200/80 mt-2"
              >
                <LogIn className="w-4 h-4" />
                <span>Masuk Petugas / Admin</span>
              </button>
            ) : (
              <div className="pt-2 border-t border-slate-200/60 space-y-1">
                {isAdmin && (
                  <button onClick={() => { onOpenUserManagement(); setMobileMenuOpen(false); }} className="w-full text-left px-3 py-2 rounded-xl text-xs font-semibold text-blue-900 bg-blue-50/80 flex items-center gap-2">
                    <UserCheck className="w-4 h-4" /><span>Manajemen Pengguna</span>
                  </button>
                )}
                {isAdmin && (
                  <button
                    onClick={() => { onOpenBrandingModal(); setMobileMenuOpen(false); }}
                    className="w-full text-left px-3 py-2 rounded-xl text-xs font-semibold text-amber-900 bg-amber-50/80 flex items-center gap-2"
                  >
                    <Building2 className="w-4 h-4 text-amber-600" />
                    <span>Ubah Nama & Logo Sekolah</span>
                  </button>
                )}
                <button
                  onClick={() => { onLogout(); setMobileMenuOpen(false); }}
                  className="w-full text-left px-3 py-2 rounded-xl text-xs font-semibold text-red-600 hover:bg-red-50/80 flex items-center gap-2"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Keluar ({currentUser.namaLengkap.split(' ')[0]})</span>
                </button>
              </div>
            )}
          </div>
        )}
      </header>

      {/* Mobile Floating Island Bottom Dock (Apple-style frosted glass dock) */}
      <div className="md:hidden fixed bottom-3 left-3 right-3 z-30 liquid-glass rounded-2xl border border-white/70 shadow-2xl safe-bottom-nav px-2 py-1.5 flex items-center justify-around">
        <button
          onClick={() => setActiveTab('form')}
          className={`flex flex-col items-center py-1 px-3 rounded-xl text-[11px] font-medium transition-all ${
            activeTab === 'form' ? 'text-blue-900 font-bold bg-white/70 shadow-2xs' : 'text-slate-500 hover:text-slate-900'
          }`}
        >
          <FileText className="w-5 h-5 mb-0.5" />
          <span>Pengaduan</span>
        </button>

        <button
          onClick={() => setActiveTab('tracking')}
          className={`flex flex-col items-center py-1 px-3 rounded-xl text-[11px] font-medium transition-all ${
            activeTab === 'tracking' ? 'text-blue-900 font-bold bg-white/70 shadow-2xs' : 'text-slate-500 hover:text-slate-900'
          }`}
        >
          <Search className="w-5 h-5 mb-0.5" />
          <span>Lacak</span>
        </button>

        {isOfficerOrAdmin && (
          <button
            onClick={() => setActiveTab('dashboard')}
            className={`flex flex-col items-center py-1 px-3 rounded-xl text-[11px] font-medium transition-all ${
              activeTab === 'dashboard' ? 'text-blue-900 font-bold bg-white/70 shadow-2xs' : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            <LayoutDashboard className="w-5 h-5 mb-0.5" />
            <span>Dashboard</span>
          </button>
        )}

        {(currentUser.role === 'kepala_sekolah' || isAdmin) && (
          <button
            onClick={() => setActiveTab('kepsek-ai')}
            className={`flex flex-col items-center py-1 px-3 rounded-xl text-[11px] font-medium transition-all ${
              activeTab === 'kepsek-ai' ? 'text-amber-800 font-bold bg-amber-50/90 shadow-2xs border border-amber-300/60' : 'text-amber-700/80 hover:text-amber-900'
            }`}
          >
            <Bot className="w-5 h-5 mb-0.5 text-amber-500" />
            <span>AI Kepsek</span>
          </button>
        )}

        {isAdmin && (
          <button
            onClick={() => setActiveTab('guide')}
            className={`flex flex-col items-center py-1 px-3 rounded-xl text-[11px] font-medium transition-all ${
              activeTab === 'guide' ? 'text-blue-900 font-bold bg-white/70 shadow-2xs' : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            <HelpCircle className="w-5 h-5 mb-0.5 text-amber-500" />
            <span>Panduan</span>
          </button>
        )}

        {!isOfficerOrAdmin && (
          <button
            onClick={onOpenLoginModal}
            className="flex flex-col items-center py-1 px-3 rounded-xl text-[11px] font-medium text-slate-500 hover:text-blue-900"
          >
            <LogIn className="w-5 h-5 mb-0.5 text-slate-400" />
            <span>Masuk</span>
          </button>
        )}
      </div>
    </>
  );
};
