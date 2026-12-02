/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { Navbar } from './components/Navbar';
import { FormPengaduan } from './components/FormPengaduan';
import { TrackingTiket } from './components/TrackingTiket';
import { DashboardPetugas } from './components/DashboardPetugas';
import { PanduanPWAModal } from './components/PanduanPWAModal';
import { PWAInstallModal } from './components/PWAInstallModal';
import { NotificationDrawer } from './components/NotificationDrawer';
import { LoginModal } from './components/LoginModal';
import { AdminBrandingModal } from './components/AdminBrandingModal';
import { AdminUserManagement } from './components/AdminUserManagement';
import { ChangePasswordModal } from './components/ChangePasswordModal';
import { ChatbotKepsek } from './components/ChatbotKepsek';
import { usePWA } from './hooks/usePWA';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { useWebPush } from './hooks/useWebPush';
import { soundEffects } from './utils/audio';
import {
  DEFAULT_BRANDING
} from './data/mockData';
import {
  PengaduanItem,
  UserSession,
  StatusPengaduan,
  InAppNotification,
  SchoolBranding
} from './types/pengaduan';
import { RefreshCw, ShieldCheck } from 'lucide-react';

export default function App() {
  // Navigation & User State (Default adalah Pelapor Publik untuk tampilan awal)
  const [activeTab, setActiveTab] = useState<'form' | 'tracking' | 'dashboard' | 'guide' | 'kepsek-ai'>('form');
  const [currentUser, setCurrentUser] = useState<UserSession>({ id: 0, username: 'pelapor_tamu', namaLengkap: 'Pelapor (Masyarakat / Siswa)', role: 'pelapor' });
  const [authChecked, setAuthChecked] = useState(false);
  const [userManagementOpen, setUserManagementOpen] = useState(false);
  const [trackedTicketId, setTrackedTicketId] = useState<string>('');
  const [soundEnabled, setSoundEnabled] = useState<boolean>(soundEffects.enabled);

  // School Branding State (Customizable by Admin)
  const [branding, setBranding] = useState<SchoolBranding>(() => {
    try {
      const saved = localStorage.getItem('smkn6_school_branding');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.logoUrl === '/icon.svg') parsed.logoUrl = DEFAULT_BRANDING.logoUrl;
        return parsed;
      }
    } catch (e) {
      console.warn('Failed to load branding:', e);
    }
    return DEFAULT_BRANDING;
  });

  // Modals & Drawers
  const [installModalOpen, setInstallModalOpen] = useState(false);
  const [notificationDrawerOpen, setNotificationDrawerOpen] = useState(false);
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [brandingModalOpen, setBrandingModalOpen] = useState(false);
  const [changePasswordModalOpen, setChangePasswordModalOpen] = useState(false);

  // Data operasional tidak lagi diambil dari LocalStorage/demo seed.
  // LocalStorage lama dibersihkan agar data usang tidak tampil sebagai data database.
  const [pengaduanList, setPengaduanList] = useState<PengaduanItem[]>([]);
  const [notifications, setNotifications] = useState<InAppNotification[]>([]);

  useEffect(() => {
    localStorage.removeItem('smkn6_pengaduan_data');
    localStorage.removeItem('smkn6_notifications_data');
  }, []);

  // Pulihkan sesi server ketika aplikasi/PWA dibuka kembali.
  useEffect(() => {
    fetch('/api/auth/me', { credentials: 'include' })
      .then(async (r) => { if (!r.ok) return null; const data = await r.json(); return data.user as UserSession | null; })
      .then((user) => {
        if (user) {
          setCurrentUser(user);
          if (user.role !== 'pelapor') {
            setActiveTab('dashboard');
          }
        }
      })
      .catch(() => undefined)
      .finally(() => setAuthChecked(true));
  }, []);

  // Petugas, Kepala Sekolah, dan Admin tidak memiliki menu Aduan dan selalu diarahkan ke Dashboard.
  useEffect(() => {
    if (currentUser.role !== 'pelapor' && activeTab === 'form') {
      setActiveTab('dashboard');
    }
  }, [currentUser.role, activeTab]);

  // Save changes to LocalStorage
  useEffect(() => {
    try {
      localStorage.setItem('smkn6_school_branding', JSON.stringify(branding));
    } catch (e) {
      console.warn('LocalStorage save branding failed:', e);
    }
  }, [branding]);

  // PWA & Connectivity Hooks
  const {
    isInstallable,
    isInstalled,
    isIOS,
    swRegistered,
    swUpdateAvailable,
    installApp,
    reloadAppForUpdate
  } = usePWA();

  const isOnline = useOnlineStatus();
  const lastTrackedPageRef = useRef<string>('');

  // Catat statistik kunjungan aplikasi secara anonim ke server.
  useEffect(() => {
    if (!authChecked || !isOnline) return;
    if (lastTrackedPageRef.current === activeTab) return;
    lastTrackedPageRef.current = activeTab;

    let visitorToken = '';
    try {
      visitorToken = localStorage.getItem('smkn6_visitor_token') || '';
      if (!/^[a-zA-Z0-9_-]{8,64}$/.test(visitorToken)) {
        visitorToken =
          typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
            ? crypto.randomUUID()
            : `v_${Date.now()}_${Math.random().toString(36).slice(2, 12)}`;
        localStorage.setItem('smkn6_visitor_token', visitorToken);
      }
    } catch {
      visitorToken = `v_${Date.now()}_${Math.random().toString(36).slice(2, 12)}`;
    }

    const width = typeof window !== 'undefined' ? window.innerWidth : 1280;
    const deviceType = width < 768 ? 'mobile' : width < 1024 ? 'tablet' : 'desktop';

    fetch('/api/analytics/visit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        visitorToken,
        page: activeTab,
        deviceType,
        isPwa: isInstalled
      })
    }).catch(() => undefined);
  }, [authChecked, isOnline, activeTab, isInstalled]);

  const {
    isSupported: isPushSupported,
    isSubscribed: isPushSubscribed,
    requestSubscription,
    unsubscribe: unsubscribePush,
    sendLocalNotification
  } = useWebPush();

  const handleToggleSound = () => {
    const newState = soundEffects.toggleAudio();
    setSoundEnabled(newState);
  };

  // Authentication Handlers
  const handleLoginSuccess = (user: UserSession) => {
    setCurrentUser(user);
    soundEffects.playNotificationChime();
    // Buka dashboard secara otomatis setelah login petugas/admin
    setActiveTab('dashboard');
  };

  const handleLogout = async () => {
    try { await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' }); } catch (e) { console.warn('Logout request failed', e); }
    setCurrentUser({ id: 0, username: 'pelapor_tamu', namaLengkap: 'Pelapor (Masyarakat / Siswa)', role: 'pelapor' }); // Kembali ke Pelapor umum
    // Jika sedang di dashboard, panduan admin, atau AI Kepsek, kembalikan ke formulir aduan publik
    if (activeTab === 'dashboard' || activeTab === 'guide' || activeTab === 'kepsek-ai') {
      setActiveTab('form');
    }
  };

  // 1. Submit pengaduan langsung ke database melalui endpoint PHP.
  const handleSubmitPengaduan = async (data: Partial<PengaduanItem>): Promise<PengaduanItem> => {
    const form = new FormData();
    form.append('judul', data.judul || '');
    form.append('kategori_id', String(data.kategoriId || ''));
    form.append('isi_pengaduan', data.isiPengaduan || '');
    form.append('lokasi_kejadian', data.lokasiKejadian || '');
    form.append('tanggal_kejadian', data.tanggalKejadian || '');
    form.append('tingkat_urgensi', data.tingkatUrgensi || 'sedang');
    form.append('sifat_laporan', data.sifatLaporan || 'rahasia');
    form.append('peran_pelapor', data.peranPelapor || 'siswa');
    form.append('nama_pelapor', data.sifatLaporan === 'anonim' ? '' : data.namaPelapor || '');
    form.append('kontak_pelapor', data.sifatLaporan === 'anonim' ? '' : data.kontakPelapor || '');

    if (data.buktiFoto && data.buktiFoto.startsWith('data:')) {
      const photoBlob = await (await fetch(data.buktiFoto)).blob();
      form.append('bukti_foto', photoBlob, 'bukti.jpg');
    }

    const response = await fetch('/api/pengaduan.php', { method: 'POST', body: form, credentials: 'include' });
    const result = await response.json().catch(() => ({}));
    if (!response.ok || result.status !== 'success' || !result.nomor_tiket) {
      throw new Error(result.message || 'Pengaduan gagal disimpan ke database.');
    }

    const now = new Date().toISOString();
    const savedReport: PengaduanItem = {
      id: String(result.id || result.nomor_tiket),
      nomorTiket: result.nomor_tiket,
      judul: data.judul || '',
      kategoriId: data.kategoriId || 1,
      kategoriNama: data.kategoriNama || '',
      bidang: data.bidang || 'Sarpras',
      isiPengaduan: data.isiPengaduan || '',
      lokasiKejadian: data.lokasiKejadian || '',
      tanggalKejadian: data.tanggalKejadian || now.slice(0, 10),
      tingkatUrgensi: data.tingkatUrgensi || 'sedang',
      sifatLaporan: data.sifatLaporan || 'rahasia',
      peranPelapor: data.peranPelapor || 'siswa',
      namaPelapor: data.namaPelapor,
      kontakPelapor: data.kontakPelapor,
      buktiFoto: data.buktiFoto,
      status: 'menunggu',
      createdAt: now,
      updatedAt: now,
      tanggapanList: [],
      riwayatList: []
    };

    soundEffects.playSuccessChime();
    if (isPushSubscribed) {
      sendLocalNotification('Pengaduan Berhasil Terkirim', `Laporan Anda telah masuk ke sistem ${branding.namaSingkat} dan menunggu verifikasi petugas.`);
    }
    return savedReport;
  };

  // 2. Update Status Handler (Officer/Admin Action - Plays Apple Notification Chime)
  const handleUpdateStatus = (
    ticketNumber: string,
    newStatus: StatusPengaduan,
    tindakan: string,
    catatan: string
  ) => {
    const target = pengaduanList.find((item) => item.nomorTiket === ticketNumber);
    if (!target || (currentUser.role === 'petugas' && target.bidang !== currentUser.bidang)) return;
    const nowIso = new Date().toISOString();
    const nowReadable = new Date().toLocaleString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });

    setPengaduanList((prev) =>
      prev.map((item) => {
        if (item.nomorTiket === ticketNumber) {
          const updatedRiwayat = [
            ...item.riwayatList,
            {
              id: `r-${Date.now()}`,
              statusLama: item.status,
              statusBaru: newStatus,
              catatan: catatan || `Status diperbarui menjadi ${newStatus}.`,
              diubahOleh: currentUser.namaLengkap,
              tanggal: nowReadable
            }
          ];

          return {
            ...item,
            status: newStatus,
            tindakanPetugas: tindakan || item.tindakanPetugas,
            petugasNama: currentUser.namaLengkap,
            updatedAt: nowIso,
            tanggalSelesai: newStatus === 'selesai' ? nowIso : item.tanggalSelesai,
            riwayatList: updatedRiwayat
          };
        }
        return item;
      })
    );

    // Play Apple Notification Sound Chime!
    soundEffects.playNotificationChime();

    // Add Notification
    const newNotif: InAppNotification = {
      id: `notif-${Date.now()}`,
      title: `Pembaruan Status Tiket ${ticketNumber}`,
      body: `Status pengaduan telah diperbarui menjadi ${newStatus.toUpperCase()} oleh ${currentUser.namaLengkap}.`,
      timestamp: 'Baru saja',
      unread: true,
      ticketNumber
    };
    setNotifications((prev) => [newNotif, ...prev]);

    // Push notification to user device (Sanitized without exposing sensitive report text)
    if (isPushSubscribed) {
      sendLocalNotification(
        `Pembaruan Tiket Pengaduan ${branding.namaSingkat}`,
        `Ada perubahan status penanganan pada tiket pengaduan ${ticketNumber}.`
      );
    }
  };

  // 3. Add Response Discussion Handler (Plays Notification Chime)
  const handleAddTanggapan = (
    ticketNumber: string,
    pesan: string,
    senderName: string,
    role: string
  ) => {
    const nowReadable = new Date().toLocaleString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });

    setPengaduanList((prev) =>
      prev.map((item) => {
        if (item.nomorTiket === ticketNumber) {
          const newTanggapan = {
            id: `t-${Date.now()}`,
            pengirimNama: senderName,
            role,
            pesan,
            tanggal: nowReadable
          };
          return {
            ...item,
            tanggapanList: [...item.tanggapanList, newTanggapan]
          };
        }
        return item;
      })
    );

    soundEffects.playNotificationChime();

    const newNotif: InAppNotification = {
      id: `notif-${Date.now()}`,
      title: `Tanggapan Baru pada Tiket ${ticketNumber}`,
      body: `${senderName} telah mengirimkan pesan tanggapan baru.`,
      timestamp: 'Baru saja',
      unread: true,
      ticketNumber
    };
    setNotifications((prev) => [newNotif, ...prev]);
  };

  // 4. Escalation Trigger by Principal / Admin
  const handleSendEscalation = (ticketNumber: string) => {
    const newNotif: InAppNotification = {
      id: `notif-${Date.now()}`,
      title: `PERINGATAN ESKALASI: Tiket ${ticketNumber}`,
      body: `Kepala Sekolah mengirim peringatan percepatan penanganan untuk laporan ${ticketNumber} yang tertunda > 3 hari.`,
      timestamp: 'Baru saja',
      unread: true,
      ticketNumber
    };
    setNotifications((prev) => [newNotif, ...prev]);

    soundEffects.playNotificationChime();

    if (isPushSubscribed) {
      sendLocalNotification(
        `Eskalasi Tugas Pengaduan ${branding.namaSingkat}`,
        'Perhatian: Terdapat aduan sekolah yang memerlukan penanganan percepatan segera.'
      );
    }
  };

  // Mark all notifications as read
  const handleMarkAllNotificationsAsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
  };

  // Unread notification count
  const unreadCount = notifications.filter((n) => n.unread).length;

  if (!authChecked) return <div className="min-h-screen flex items-center justify-center text-sm text-slate-500">Memeriksa sesi aplikasi...</div>;

  return (
    <div className="min-h-screen relative overflow-x-hidden font-sans selection:bg-blue-600 selection:text-white bg-slate-50/75 flex flex-col">

      {/* Apple Liquid Glass Ambient Gradient Mesh Orbs */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden -z-10">
        <div className="absolute -top-32 -left-32 w-[34rem] h-[34rem] bg-blue-500/15 rounded-full blur-3xl animate-blob-1"></div>
        <div className="absolute top-1/4 -right-32 w-[38rem] h-[38rem] bg-indigo-500/15 rounded-full blur-3xl animate-blob-2"></div>
        <div className="absolute -bottom-32 left-1/4 w-[36rem] h-[36rem] bg-cyan-400/15 rounded-full blur-3xl animate-blob-3"></div>
      </div>

      {/* Top Navbar & Header (Tampilan dibatasi sesuai peran + Liquid Glass) */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        currentUser={currentUser}
        branding={branding}
        isOnline={isOnline}
        isInstallable={isInstallable}
        isInstalled={isInstalled}
        isIOS={isIOS}
        onOpenInstallModal={() => setInstallModalOpen(true)}
        onOpenNotifications={() => setNotificationDrawerOpen(true)}
        onOpenLoginModal={() => setLoginModalOpen(true)}
        onOpenBrandingModal={() => setBrandingModalOpen(true)}
        onOpenUserManagement={() => setUserManagementOpen(true)}
        onOpenChangePassword={() => setChangePasswordModalOpen(true)}
        onLogout={handleLogout}
        unreadCount={unreadCount}
        soundEnabled={soundEnabled}
        onToggleSound={handleToggleSound}
      />

      {/* Main Content View Switcher */}
      <div className={isOnline ? 'pt-16' : 'pt-24'}>
        {/* Service Worker Update Toast */}
        {swUpdateAvailable && (
          <div className="liquid-glass-dark text-white text-xs sm:text-sm py-2 px-4 shadow-xl flex items-center justify-between gap-2 border-y border-white/20">
            <div className="flex items-center gap-2 min-w-0">
              <RefreshCw className="w-4 h-4 animate-spin text-amber-400 shrink-0" />
              <span className="truncate">Pembaruan Portal {branding.namaSingkat} tersedia.</span>
            </div>
            <button
              type="button"
              onClick={reloadAppForUpdate}
              className="h-8 px-3 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold rounded-full text-xs transition shadow-md whitespace-nowrap shrink-0 flex items-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Perbarui</span>
            </button>
          </div>
        )}
        <main className="flex-1 safe-bottom"><div className="max-w-7xl mx-auto w-full px-2 sm:px-4">
        {/* TAB 1: FORM PENGADUAN (Khusus Publik / Pelapor) */}
        {activeTab === 'form' && currentUser.role === 'pelapor' && (
          <FormPengaduan
            onSubmitPengaduan={handleSubmitPengaduan}
            isOnline={isOnline}
            onGoToTracking={(ticketNum) => {
              setTrackedTicketId(ticketNum);
              setActiveTab('tracking');
            }}
            onRequestPushForTicket={(ticketNum) => {
              requestSubscription(ticketNum);
            }}
            branding={branding}
          />
        )}

        {/* TAB 2: LACAK TIKET (Tampilan Publik) */}
        {activeTab === 'tracking' && (
          <TrackingTiket
            pengaduanList={currentUser.role === 'petugas' ? pengaduanList.filter((item) => item.bidang === currentUser.bidang) : pengaduanList}
            initialTicketNumber={trackedTicketId}
            onAddTanggapan={handleAddTanggapan}
            onRequestPushForTicket={(ticketNum) => {
              requestSubscription(ticketNum);
            }}
            currentUser={currentUser}
          />
        )}

        {/* TAB 3: DASHBOARD PETUGAS (Hanya terbuka jika akun Petugas/Admin/Kepsek) */}
        {activeTab === 'dashboard' && (
          <DashboardPetugas
            pengaduanList={currentUser.role === 'petugas' ? pengaduanList.filter((item) => item.bidang === currentUser.bidang) : pengaduanList}
            currentUser={currentUser}
            onUpdateStatus={handleUpdateStatus}
            onSelectTicketForDetail={(ticketNum) => {
              setTrackedTicketId(ticketNum);
              setActiveTab('tracking');
            }}
            onSendEscalation={handleSendEscalation}
            onOpenLoginModal={() => setLoginModalOpen(true)}
            onOpenKepsekAI={() => setActiveTab('kepsek-ai')}
          />
        )}

        {/* TAB 4: ASISTEN AI EKSEKUTIF KEPSEK (Khusus Kepala Sekolah & Admin) */}
        {activeTab === 'kepsek-ai' && (
          <ChatbotKepsek
            pengaduanList={pengaduanList}
            currentUser={currentUser}
            branding={branding}
            onOpenLoginModal={() => setLoginModalOpen(true)}
          />
        )}

        {/* TAB 5: PANDUAN PWA & PHP (Khusus Administrator) */}
        {activeTab === 'guide' && (
          <PanduanPWAModal
            currentUser={currentUser}
            branding={branding}
            onOpenLoginModal={() => setLoginModalOpen(true)}
            onOpenBrandingModal={() => setBrandingModalOpen(true)}
          />
        )}
      </div></main></div>

      {/* PWA Install Modal (Tailored for Android, iOS Safari & Desktop) */}
      <PWAInstallModal
        isOpen={installModalOpen}
        onClose={() => setInstallModalOpen(false)}
        isInstallable={isInstallable}
        isInstalled={isInstalled}
        isIOS={isIOS}
        onInstall={installApp}
        swRegistered={swRegistered}
      />

      {/* In-App & Web Push Notification Drawer */}
      <NotificationDrawer
        isOpen={notificationDrawerOpen}
        onClose={() => setNotificationDrawerOpen(false)}
        notifications={notifications}
        onMarkAllAsRead={handleMarkAllNotificationsAsRead}
        onSelectTicket={(ticketNum) => {
          setTrackedTicketId(ticketNum);
          setActiveTab('tracking');
        }}
        isPushSubscribed={isPushSubscribed}
        isPushSupported={isPushSupported}
        onRequestPush={() => requestSubscription()}
        onUnsubscribePush={unsubscribePush}
        onSendTestPush={() => {
          soundEffects.playNotificationChime();
          sendLocalNotification(
            `Uji Notifikasi ${branding.namaSingkat}`,
            'Sistem notifikasi pengaduan berfungsi dengan prima pada perangkat Anda.'
          );
        }}
      />

      {/* Login Petugas & Admin Modal */}
      <LoginModal
        isOpen={loginModalOpen}
        onClose={() => setLoginModalOpen(false)}
        onLoginSuccess={handleLoginSuccess}
        targetRoleNotice="Masuk dengan akun Petugas atau Administrator untuk mengelola disposisi laporan dan data sekolah."
      />

      {/* Admin School Branding Customizer Modal */}
      <AdminBrandingModal
        isOpen={brandingModalOpen}
        onClose={() => setBrandingModalOpen(false)}
        branding={branding}
        onSaveBranding={(newBranding) => setBranding(newBranding)}
      />

      <AdminUserManagement isOpen={userManagementOpen} onClose={() => setUserManagementOpen(false)} />

      <ChangePasswordModal
        isOpen={changePasswordModalOpen}
        onClose={() => setChangePasswordModalOpen(false)}
        currentUser={currentUser}
      />

      {/* Bottom Footer (Desktop - Liquid Glass style) */}
      <footer className="hidden md:block liquid-glass border-t border-white/60 py-6 text-center text-xs text-slate-500 mt-12">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-blue-900" />
            <span className="font-semibold text-slate-800">{branding.namaSekolah}</span>
            <span>•</span>
            <span>{branding.slogan}</span>
          </div>
          <div className="text-slate-400">
            Apple Liquid Glass UI • Web Audio Chimes • Backend PHP Native & MySQL
          </div>
        </div>
      </footer>

    </div>
  );
}
