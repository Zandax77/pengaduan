import React, { useEffect, useRef, useState } from 'react';
import {
  Download,
  Bell,
  WifiOff,
  Menu,
  X,
  FilePlus2,
  Search,
  LayoutGrid,
  HelpCircle,
  UserCheck,
  LogIn,
  LogOut,
  Building2,
  Volume2,
  VolumeX,
  Sparkles,
  Users,
  ChevronDown,
  KeyRound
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
  onOpenChangePassword: () => void;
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
  isInstalled,
  isIOS,
  onOpenInstallModal,
  onOpenNotifications,
  onOpenLoginModal,
  onOpenBrandingModal,
  onOpenUserManagement,
  onOpenChangePassword,
  onLogout,
  unreadCount,
  soundEnabled,
  onToggleSound
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!userDropdownOpen) return;
    const handleOutsideClick = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setUserDropdownOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setUserDropdownOpen(false);
    };
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [userDropdownOpen]);

  const isOfficerOrAdmin = currentUser.role !== 'pelapor';
  const isAdmin = currentUser.role === 'admin';
  const canUseKepsekAI = currentUser.role === 'kepala_sekolah' || isAdmin;
  const canAccessForm = !isOfficerOrAdmin;

  const roleShortLabel =
    currentUser.role === 'admin' ? 'Admin' : currentUser.role === 'kepala_sekolah' ? 'Kepsek' : 'Petugas';

  const navBtnClass = (isActive: boolean, isSpecialAI = false) =>
    `h-9 px-2.5 lg:px-3 rounded-full text-[11px] lg:text-xs font-semibold whitespace-nowrap shrink-0 transition-all flex items-center justify-center gap-1 lg:gap-1.5 ${
      isActive
        ? isSpecialAI
          ? 'bg-gradient-to-r from-amber-500 to-indigo-900 text-white shadow-sm'
          : 'bg-blue-900 text-white shadow-sm'
        : isSpecialAI
        ? 'text-amber-900 bg-amber-50/80 hover:bg-amber-100/90 border border-amber-200/70'
        : 'text-slate-600 hover:text-slate-900 hover:bg-white/75'
    }`;

  return (
    <>
      {/* Main Top Header - Apple iOS Liquid Glass Style */}
      <header
        className="fixed top-0 left-0 right-0 z-50 liquid-glass border-b border-white/60 shadow-xs transition-all duration-300"
        style={{ backdropFilter: 'blur(18px) saturate(180%)' }}
      >
        {!isOnline && (
          <div className="bg-amber-500/95 text-white text-[11px] font-medium py-1 px-4 text-center flex items-center justify-center gap-1.5">
            <WifiOff className="w-3.5 h-3.5 shrink-0 animate-pulse" />
            <span className="truncate">Mode Offline aktif — koneksi diperlukan untuk kirim &amp; sinkronisasi.</span>
          </div>
        )}

        <div className="max-w-7xl mx-auto px-3 sm:px-5 lg:px-6">
          <div className="flex items-center justify-between gap-2 h-16">
            {/* School Brand & Logo */}
            <button
              type="button"
              onClick={() => setActiveTab(canAccessForm ? 'form' : 'dashboard')}
              className="flex items-center gap-2.5 min-w-0 shrink cursor-pointer group text-left"
              title={branding.namaSekolah}
            >
              <div className="w-10 h-10 rounded-2xl bg-white flex items-center justify-center shadow-sm p-0.5 overflow-hidden border border-slate-200/80 shrink-0 group-hover:scale-105 transition-transform duration-300">
                <img
                  src={branding.logoUrl}
                  alt={branding.namaSekolah}
                  className="w-full h-full object-contain"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                  }}
                />
              </div>
              <div className="min-w-0 hidden sm:block">
                <span className="font-extrabold text-sm lg:text-base text-slate-900 tracking-tight leading-tight block truncate max-w-[105px] lg:max-w-[170px]">
                  {branding.namaSingkat}
                </span>
                <p className="text-[11px] text-slate-500 font-medium hidden xl:block truncate max-w-[190px]">
                  {branding.slogan}
                </p>
              </div>
            </button>

            {/* Desktop Navigation Pills (iOS Icon-Dominant) */}
            <nav
              aria-label="Navigasi utama"
              className="hidden md:flex items-center gap-0.5 lg:gap-1 p-1 bg-white/55 border border-white/80 rounded-full backdrop-blur-md shadow-2xs shrink-0"
            >
              {canAccessForm && (
                <button
                  type="button"
                  onClick={() => setActiveTab('form')}
                  className={navBtnClass(activeTab === 'form')}
                  title="Buat Pengaduan"
                  aria-label="Buat Pengaduan"
                >
                  <FilePlus2 className="w-4 h-4 shrink-0" />
                  <span>Aduan</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setActiveTab('tracking')}
                className={navBtnClass(activeTab === 'tracking')}
                title="Lacak Tiket"
                aria-label="Lacak Tiket"
              >
                <Search className="w-4 h-4 shrink-0" />
                <span>Lacak</span>
              </button>

              {isOfficerOrAdmin && (
                <button
                  type="button"
                  onClick={() => setActiveTab('dashboard')}
                  className={navBtnClass(activeTab === 'dashboard')}
                  title="Dashboard Petugas"
                  aria-label="Dashboard Petugas"
                >
                  <LayoutGrid className="w-4 h-4 shrink-0" />
                  <span>Dasbor</span>
                </button>
              )}

              {canUseKepsekAI && (
                <button
                  type="button"
                  onClick={() => setActiveTab('kepsek-ai')}
                  className={navBtnClass(activeTab === 'kepsek-ai', true)}
                  title="Asisten AI Kepala Sekolah"
                  aria-label="Asisten AI Kepala Sekolah"
                >
                  <Sparkles className={`w-4 h-4 shrink-0 ${activeTab === 'kepsek-ai' ? 'text-amber-300' : 'text-amber-500'}`} />
                  <span>AI</span>
                </button>
              )}

              {isAdmin && (
                <button
                  type="button"
                  onClick={() => setActiveTab('guide')}
                  className={navBtnClass(activeTab === 'guide')}
                  title="Panduan PWA & Sistem"
                  aria-label="Panduan PWA & Sistem"
                >
                  <HelpCircle className={`w-4 h-4 shrink-0 ${activeTab === 'guide' ? 'text-amber-300' : 'text-amber-500'}`} />
                  <span>Panduan</span>
                </button>
              )}
            </nav>

            {/* Right Side Controls: Uniform iOS Circular & Pill Buttons */}
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={onToggleSound}
                className={`w-9 h-9 rounded-full flex items-center justify-center transition-all border shrink-0 ${
                  soundEnabled
                    ? 'bg-blue-50/90 text-blue-700 border-blue-200/80 shadow-2xs'
                    : 'bg-white/60 text-slate-400 border-slate-200/70 hover:bg-white'
                }`}
                title={soundEnabled ? 'Efek Suara Aktif' : 'Efek Suara Dibisukan'}
                aria-label={soundEnabled ? 'Matikan Efek Suara' : 'Aktifkan Efek Suara'}
              >
                {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              </button>

              {!isInstalled && (
                <button
                  type="button"
                  onClick={onOpenInstallModal}
                  className="h-9 w-9 lg:w-auto lg:px-3.5 rounded-full flex items-center justify-center gap-1.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white text-xs font-semibold shadow-sm transition-all active:scale-95 shrink-0 whitespace-nowrap"
                  title={isIOS ? 'Pasang Aplikasi di iOS' : 'Instal Aplikasi PWA'}
                  aria-label={isIOS ? 'Pasang Aplikasi di iOS' : 'Instal Aplikasi PWA'}
                >
                  <Download className="w-4 h-4 shrink-0" />
                  <span className="hidden lg:inline">{isIOS ? 'iOS' : 'Instal'}</span>
                </button>
              )}

              <button
                type="button"
                onClick={onOpenNotifications}
                className="relative w-9 h-9 rounded-full flex items-center justify-center text-slate-600 hover:text-slate-900 bg-white/60 hover:bg-white border border-slate-200/70 transition shrink-0"
                aria-label="Pemberitahuan"
                title="Pemberitahuan"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 bg-red-600 text-white text-[10px] font-bold rounded-full flex items-center justify-center shadow-sm">
                    {unreadCount}
                  </span>
                )}
              </button>

              {!isOfficerOrAdmin ? (
                <button
                  type="button"
                  onClick={onOpenLoginModal}
                  className="h-9 w-9 sm:w-auto sm:px-3.5 rounded-full flex items-center justify-center gap-1.5 bg-white/80 hover:bg-white text-slate-800 text-xs font-semibold border border-slate-200/80 shadow-2xs transition shrink-0 whitespace-nowrap"
                  title="Masuk Petugas / Admin"
                  aria-label="Masuk Petugas / Admin"
                >
                  <LogIn className="w-4 h-4 text-blue-900 shrink-0" />
                  <span className="hidden sm:inline">Masuk</span>
                </button>
              ) : (
                <>
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={onOpenBrandingModal}
                      className="hidden lg:flex w-9 h-9 rounded-full items-center justify-center bg-amber-50/90 hover:bg-amber-100 text-amber-800 border border-amber-200/80 shadow-2xs transition shrink-0"
                      title="Nama & Logo Sekolah"
                      aria-label="Nama & Logo Sekolah"
                    >
                      <Building2 className="w-4 h-4 text-amber-600 shrink-0" />
                    </button>
                  )}

                  {isAdmin && (
                    <button
                      type="button"
                      onClick={onOpenUserManagement}
                      className="hidden lg:flex w-9 h-9 rounded-full items-center justify-center bg-blue-50/90 hover:bg-blue-100 text-blue-900 border border-blue-200/80 shadow-2xs transition shrink-0"
                      title="Kelola Pengguna"
                      aria-label="Kelola Pengguna"
                    >
                      <Users className="w-4 h-4 shrink-0" />
                    </button>
                  )}

                  <div ref={dropdownRef} className="relative shrink-0">
                    <button
                      type="button"
                      onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                      className="h-9 px-2.5 sm:px-3 rounded-full flex items-center gap-1.5 bg-blue-50/90 border border-blue-200/80 hover:bg-blue-100/90 text-xs font-semibold text-blue-950 shadow-2xs transition whitespace-nowrap shrink-0"
                      title={`${currentUser.namaLengkap} (${roleShortLabel})`}
                      aria-label="Menu Profil"
                      aria-expanded={userDropdownOpen}
                      aria-haspopup="menu"
                    >
                      <UserCheck className="w-4 h-4 text-blue-700 shrink-0" />
                      <span className="text-[11px] bg-blue-900 text-white px-2 py-0.5 rounded-full font-bold hidden sm:inline">
                        {roleShortLabel}
                      </span>
                      <ChevronDown className={`w-3.5 h-3.5 text-blue-700 hidden md:inline transition-transform ${userDropdownOpen ? 'rotate-180' : ''}`} />
                    </button>

                    {userDropdownOpen && (
                      <div
                        className="absolute right-0 mt-2 w-60 liquid-glass-card rounded-2xl py-2 z-50 text-xs animate-scale-up"
                        onClick={() => setUserDropdownOpen(false)}
                      >
                        <div className="px-3.5 py-2 border-b border-slate-200/60">
                          <p className="font-bold text-slate-900 truncate">{currentUser.namaLengkap}</p>
                          <p className="text-[11px] text-slate-500 capitalize truncate">
                            {currentUser.role.replace('_', ' ')} {currentUser.bidang ? `• ${currentUser.bidang}` : ''}
                          </p>
                        </div>

                        {isAdmin && (
                          <button
                            type="button"
                            onClick={onOpenBrandingModal}
                            className="w-full text-left px-3.5 py-2.5 flex items-center gap-2.5 hover:bg-amber-50/80 text-amber-900 font-semibold border-b border-slate-200/60 transition"
                          >
                            <Building2 className="w-4 h-4 text-amber-600 shrink-0" />
                            <span>Nama &amp; Logo Sekolah</span>
                          </button>
                        )}

                        {isAdmin && (
                          <button
                            type="button"
                            onClick={onOpenUserManagement}
                            className="w-full text-left px-3.5 py-2.5 flex items-center gap-2.5 hover:bg-blue-50/80 text-blue-900 font-semibold border-b border-slate-200/60 transition"
                          >
                            <Users className="w-4 h-4 shrink-0" />
                            <span>Kelola Pengguna</span>
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={onOpenChangePassword}
                          className="w-full text-left px-3.5 py-2.5 flex items-center gap-2.5 hover:bg-slate-50 text-slate-800 font-semibold border-b border-slate-200/60 transition"
                        >
                          <KeyRound className="w-4 h-4 text-blue-700 shrink-0" />
                          <span>Ubah Kata Sandi</span>
                        </button>

                        <button
                          type="button"
                          onClick={onLogout}
                          className="w-full text-left px-3.5 py-2.5 flex items-center gap-2.5 hover:bg-red-50/80 text-red-700 font-semibold transition"
                        >
                          <LogOut className="w-4 h-4 shrink-0" />
                          <span>Keluar</span>
                        </button>
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={onOpenChangePassword}
                    className="hidden lg:flex w-9 h-9 rounded-full items-center justify-center bg-slate-100/90 hover:bg-slate-200/90 text-slate-700 border border-slate-200/80 shadow-2xs transition shrink-0"
                    title="Ubah Kata Sandi"
                    aria-label="Ubah Kata Sandi"
                  >
                    <KeyRound className="w-4 h-4 shrink-0" />
                  </button>

                  <button
                    type="button"
                    onClick={onLogout}
                    className="hidden lg:flex w-9 h-9 rounded-full items-center justify-center bg-red-50/90 hover:bg-red-100 text-red-700 border border-red-200/80 shadow-2xs transition shrink-0"
                    title="Keluar"
                    aria-label="Keluar"
                  >
                    <LogOut className="w-4 h-4 shrink-0" />
                  </button>
                </>
              )}

              {/* Mobile Hamburger */}
              <button
                type="button"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="md:hidden w-9 h-9 rounded-full flex items-center justify-center text-slate-600 hover:text-slate-900 bg-white/60 hover:bg-white border border-slate-200/70 transition shrink-0"
                aria-label="Menu"
              >
                {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-white/60 liquid-glass px-4 pt-2.5 pb-4 space-y-1.5 shadow-lg">
            {canAccessForm && (
              <button
                type="button"
                onClick={() => { setActiveTab('form'); setMobileMenuOpen(false); }}
                className={`w-full text-left px-3.5 py-2.5 rounded-xl text-sm font-semibold flex items-center gap-3 ${
                  activeTab === 'form' ? 'bg-blue-900 text-white' : 'text-slate-700 hover:bg-white/70'
                }`}
              >
                <FilePlus2 className="w-4 h-4 shrink-0" />
                <span>Buat Pengaduan</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => { setActiveTab('tracking'); setMobileMenuOpen(false); }}
              className={`w-full text-left px-3.5 py-2.5 rounded-xl text-sm font-semibold flex items-center gap-3 ${
                activeTab === 'tracking' ? 'bg-blue-900 text-white' : 'text-slate-700 hover:bg-white/70'
              }`}
            >
              <Search className="w-4 h-4 shrink-0" />
              <span>Lacak Tiket</span>
            </button>

            {isOfficerOrAdmin && (
              <button
                type="button"
                onClick={() => { setActiveTab('dashboard'); setMobileMenuOpen(false); }}
                className={`w-full text-left px-3.5 py-2.5 rounded-xl text-sm font-semibold flex items-center gap-3 ${
                  activeTab === 'dashboard' ? 'bg-blue-900 text-white' : 'text-slate-700 hover:bg-white/70'
                }`}
              >
                <LayoutGrid className="w-4 h-4 shrink-0" />
                <span>Dasbor Petugas</span>
              </button>
            )}

            {canUseKepsekAI && (
              <button
                type="button"
                onClick={() => { setActiveTab('kepsek-ai'); setMobileMenuOpen(false); }}
                className={`w-full text-left px-3.5 py-2.5 rounded-xl text-sm font-semibold flex items-center gap-3 ${
                  activeTab === 'kepsek-ai'
                    ? 'bg-gradient-to-r from-amber-600 to-indigo-900 text-white'
                    : 'text-amber-900 bg-amber-50/80 hover:bg-amber-100'
                }`}
              >
                <Sparkles className="w-4 h-4 text-amber-500 shrink-0" />
                <span>AI Kepsek</span>
              </button>
            )}

            {isAdmin && (
              <button
                type="button"
                onClick={() => { setActiveTab('guide'); setMobileMenuOpen(false); }}
                className={`w-full text-left px-3.5 py-2.5 rounded-xl text-sm font-semibold flex items-center gap-3 ${
                  activeTab === 'guide' ? 'bg-blue-900 text-white' : 'text-slate-700 hover:bg-white/70'
                }`}
              >
                <HelpCircle className="w-4 h-4 text-amber-500 shrink-0" />
                <span>Panduan Sistem</span>
              </button>
            )}

            <button
              type="button"
              onClick={onToggleSound}
              className="w-full text-left px-3.5 py-2.5 rounded-xl text-sm font-medium flex items-center justify-between text-slate-700 hover:bg-white/70"
            >
              <span className="flex items-center gap-3">
                {soundEnabled ? <Volume2 className="w-4 h-4 text-blue-700" /> : <VolumeX className="w-4 h-4 text-slate-400" />}
                <span>Efek Suara</span>
              </span>
              <span className="text-xs font-bold text-blue-900">{soundEnabled ? 'Aktif' : 'Bisu'}</span>
            </button>

            {!isOfficerOrAdmin ? (
              <button
                type="button"
                onClick={() => { onOpenLoginModal(); setMobileMenuOpen(false); }}
                className="w-full text-left px-3.5 py-2.5 rounded-xl text-sm font-bold flex items-center gap-3 bg-blue-50/90 text-blue-900 border border-blue-200/80 mt-2"
              >
                <LogIn className="w-4 h-4 shrink-0" />
                <span>Masuk Petugas / Admin</span>
              </button>
            ) : (
              <div className="pt-2 border-t border-slate-200/60 space-y-1.5">
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => { onOpenUserManagement(); setMobileMenuOpen(false); }}
                    className="w-full text-left px-3.5 py-2.5 rounded-xl text-xs font-semibold text-blue-900 bg-blue-50/90 flex items-center gap-2.5"
                  >
                    <Users className="w-4 h-4 shrink-0" />
                    <span>Kelola Pengguna</span>
                  </button>
                )}
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => { onOpenBrandingModal(); setMobileMenuOpen(false); }}
                    className="w-full text-left px-3.5 py-2.5 rounded-xl text-xs font-semibold text-amber-900 bg-amber-50/90 flex items-center gap-2.5"
                  >
                    <Building2 className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>Nama &amp; Logo Sekolah</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => { onOpenChangePassword(); setMobileMenuOpen(false); }}
                  className="w-full text-left px-3.5 py-2.5 rounded-xl text-xs font-semibold text-slate-800 bg-white/80 hover:bg-white flex items-center gap-2.5"
                >
                  <KeyRound className="w-4 h-4 text-blue-700 shrink-0" />
                  <span>Ubah Kata Sandi</span>
                </button>
                <button
                  type="button"
                  onClick={() => { onLogout(); setMobileMenuOpen(false); }}
                  className="w-full text-left px-3.5 py-2.5 rounded-xl text-xs font-semibold text-red-600 hover:bg-red-50/80 flex items-center gap-2.5"
                >
                  <LogOut className="w-4 h-4 shrink-0" />
                  <span>Keluar ({currentUser.namaLengkap.split(' ')[0]})</span>
                </button>
              </div>
            )}
          </div>
        )}
      </header>

      {/* Mobile Floating Island Bottom Dock (iOS Tab Bar) */}
      <nav
        aria-label="Navigasi seluler"
        className="md:hidden fixed bottom-3 left-3 right-3 z-40 liquid-glass rounded-3xl border border-white/80 shadow-2xl safe-bottom-nav px-1.5 py-1.5 flex items-center justify-around gap-1"
      >
        {canAccessForm && (
          <button
            type="button"
            onClick={() => setActiveTab('form')}
            className={`flex-1 min-w-0 flex flex-col items-center justify-center py-1.5 px-1 rounded-2xl text-[10px] font-semibold transition-all ${
              activeTab === 'form' ? 'text-blue-900 font-bold bg-white/85 shadow-2xs' : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            <FilePlus2 className="w-5 h-5 mb-0.5 shrink-0" />
            <span className="truncate max-w-full">Aduan</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => setActiveTab('tracking')}
          className={`flex-1 min-w-0 flex flex-col items-center justify-center py-1.5 px-1 rounded-2xl text-[10px] font-semibold transition-all ${
            activeTab === 'tracking' ? 'text-blue-900 font-bold bg-white/85 shadow-2xs' : 'text-slate-500 hover:text-slate-900'
          }`}
        >
          <Search className="w-5 h-5 mb-0.5 shrink-0" />
          <span className="truncate max-w-full">Lacak</span>
        </button>

        {isOfficerOrAdmin && (
          <button
            type="button"
            onClick={() => setActiveTab('dashboard')}
            className={`flex-1 min-w-0 flex flex-col items-center justify-center py-1.5 px-1 rounded-2xl text-[10px] font-semibold transition-all ${
              activeTab === 'dashboard' ? 'text-blue-900 font-bold bg-white/85 shadow-2xs' : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            <LayoutGrid className="w-5 h-5 mb-0.5 shrink-0" />
            <span className="truncate max-w-full">Dasbor</span>
          </button>
        )}

        {canUseKepsekAI && (
          <button
            type="button"
            onClick={() => setActiveTab('kepsek-ai')}
            className={`flex-1 min-w-0 flex flex-col items-center justify-center py-1.5 px-1 rounded-2xl text-[10px] font-semibold transition-all ${
              activeTab === 'kepsek-ai'
                ? 'text-amber-800 font-bold bg-amber-50/95 shadow-2xs border border-amber-300/60'
                : 'text-amber-700/80 hover:text-amber-900'
            }`}
          >
            <Sparkles className="w-5 h-5 mb-0.5 text-amber-500 shrink-0" />
            <span className="truncate max-w-full">AI</span>
          </button>
        )}

        {isAdmin && (
          <button
            type="button"
            onClick={() => setActiveTab('guide')}
            className={`flex-1 min-w-0 flex flex-col items-center justify-center py-1.5 px-1 rounded-2xl text-[10px] font-semibold transition-all ${
              activeTab === 'guide' ? 'text-blue-900 font-bold bg-white/85 shadow-2xs' : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            <HelpCircle className="w-5 h-5 mb-0.5 text-amber-500 shrink-0" />
            <span className="truncate max-w-full">Panduan</span>
          </button>
        )}

        {!isOfficerOrAdmin && (
          <button
            type="button"
            onClick={onOpenLoginModal}
            className="flex-1 min-w-0 flex flex-col items-center justify-center py-1.5 px-1 rounded-2xl text-[10px] font-semibold text-slate-500 hover:text-blue-900"
          >
            <LogIn className="w-5 h-5 mb-0.5 text-slate-500 shrink-0" />
            <span className="truncate max-w-full">Masuk</span>
          </button>
        )}
      </nav>
    </>
  );
};
