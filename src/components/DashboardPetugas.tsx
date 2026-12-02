import React, { useCallback, useEffect, useState } from 'react';
import { 
  LayoutDashboard, 
  Filter, 
  CheckCircle2, 
  Clock, 
  AlertTriangle, 
  ArrowUpRight, 
  UserCheck, 
  ShieldAlert, 
  Search, 
  Edit3, 
  Eye, 
  ChevronRight,
  TrendingUp,
  Award,
  BellRing,
  Send,
  X,
  Lock,
  LogIn,
  Bot,
  Sparkles,
  Users,
  BarChart3,
  Smartphone,
  Monitor,
  Tablet,
  RefreshCw
} from 'lucide-react';
import { BidangSekolah, PengaduanItem, StatusPengaduan, UserSession, VisitorStats } from '../types/pengaduan';

interface DashboardPetugasProps {
  pengaduanList: PengaduanItem[];
  currentUser: UserSession;
  onUpdateStatus: (ticketNumber: string, newStatus: StatusPengaduan, tindakan: string, catatan: string) => void;
  onSelectTicketForDetail: (ticketNumber: string) => void;
  onSendEscalation: (ticketNumber: string) => void;
  onOpenLoginModal?: () => void;
  onOpenKepsekAI?: () => void;
}

export const DashboardPetugas: React.FC<DashboardPetugasProps> = ({
  pengaduanList,
  currentUser,
  onUpdateStatus,
  onSelectTicketForDetail,
  onSendEscalation,
  onOpenLoginModal,
  onOpenKepsekAI
}) => {
  const [filterStatus, setFilterStatus] = useState<string>('semua');
  const [filterBidang, setFilterBidang] = useState<string>('semua');
  const [searchQuery, setSearchQuery] = useState('');
  
  // Status update modal state
  const [activeModalTicket, setActiveModalTicket] = useState<PengaduanItem | null>(null);
  const [newStatusInput, setNewStatusInput] = useState<StatusPengaduan>('diproses');
  const [tindakanInput, setTindakanInput] = useState('');
  const [catatanInput, setCatatanInput] = useState('');
  const [escalatedAlert, setEscalatedAlert] = useState<string | null>(null);

  const canViewVisitorStats = currentUser.role === 'kepala_sekolah' || currentUser.role === 'admin';
  const [visitorStats, setVisitorStats] = useState<VisitorStats | null>(null);
  const [visitorLoading, setVisitorLoading] = useState(false);
  const [visitorError, setVisitorError] = useState<string | null>(null);

  const fetchVisitorStats = useCallback(async () => {
    if (!canViewVisitorStats) return;
    setVisitorLoading(true);
    setVisitorError(null);
    try {
      const res = await fetch('/api/analytics/visitors', { credentials: 'include' });
      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        throw new Error('Endpoint statistik server belum aktif. Restart server backend atau periksa konfigurasi API.');
      }
      const data = await res.json().catch(() => null);
      if (!res.ok || !data) {
        throw new Error(data?.error || `Gagal memuat statistik pengunjung (HTTP ${res.status}).`);
      }
      setVisitorStats(data as VisitorStats);
    } catch (err) {
      setVisitorError(err instanceof Error ? err.message : 'Gagal memuat statistik pengunjung.');
    } finally {
      setVisitorLoading(false);
    }
  }, [canViewVisitorStats]);

  useEffect(() => {
    if (canViewVisitorStats) {
      fetchVisitorStats();
    }
  }, [canViewVisitorStats, fetchVisitorStats]);

  // Access Gate for Officers/Admin Only
  if (currentUser.role === 'pelapor') {
    return (
      <div className="max-w-md mx-auto my-12 px-4 text-center animate-fade-in">
        <div className="bg-white rounded-2xl p-8 border border-slate-200 shadow-xl space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center mx-auto shadow-inner">
            <Lock className="w-8 h-8" />
          </div>
          <h2 className="text-xl font-bold text-slate-900">Dashboard Khusus Petugas</h2>
          <p className="text-xs text-slate-600 leading-relaxed">
            Halaman ini memuat data penanganan aduan, disposisi bidang, dan eskalasi pimpinan. Anda harus masuk dengan akun Petugas atau Administrator sekolah untuk membukanya.
          </p>
          <button
            onClick={onOpenLoginModal}
            className="w-full py-3 px-4 bg-blue-900 hover:bg-blue-800 text-white rounded-xl text-xs sm:text-sm font-bold shadow-md transition flex items-center justify-center gap-2"
          >
            <LogIn className="w-4 h-4" />
            <span>Masuk dengan Akun Petugas / Admin</span>
          </button>
        </div>
      </div>
    );
  }

  // Filter complaints
  const filteredList = pengaduanList.filter((item) => {
    if (filterStatus !== 'semua' && item.status !== filterStatus) return false;
    if (filterBidang !== 'semua' && item.bidang !== filterBidang) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchTitle = item.judul.toLowerCase().includes(q);
      const matchTicket = item.nomorTiket.toLowerCase().includes(q);
      const matchDesc = item.isiPengaduan.toLowerCase().includes(q);
      if (!matchTitle && !matchTicket && !matchDesc) return false;
    }
    return true;
  });

  // KPI Metrics Calculation
  const totalReports = pengaduanList.length;
  const selesaiCount = pengaduanList.filter((p) => p.status === 'selesai').length;
  const diprosesCount = pengaduanList.filter((p) => p.status === 'diproses' || p.status === 'diverifikasi').length;
  const menungguCount = pengaduanList.filter((p) => p.status === 'menunggu').length;
  const completionRate = totalReports > 0 ? Math.round((selesaiCount / totalReports) * 100) : 0;

  // Cek Laporan Terlambat / Tertunda > 3 hari (SLA Escalation Flag)
  const isOverdue = (createdAt: string, status: StatusPengaduan) => {
    if (status === 'selesai' || status === 'ditolak') return false;
    const created = new Date(createdAt).getTime();
    const now = Date.now();
    const diffDays = (now - created) / (1000 * 60 * 60 * 24);
    return diffDays >= 3;
  };

  const overdueReports = pengaduanList.filter((p) => isOverdue(p.createdAt, p.status));

  // Department distribution
  const bidangStats: Record<BidangSekolah, number> = {
    Sarpras: pengaduanList.filter((p) => p.bidang === 'Sarpras').length,
    Kesiswaan: pengaduanList.filter((p) => p.bidang === 'Kesiswaan').length,
    Kurikulum: pengaduanList.filter((p) => p.bidang === 'Kurikulum').length,
    BK: pengaduanList.filter((p) => p.bidang === 'BK').length,
    Humas: pengaduanList.filter((p) => p.bidang === 'Humas').length,
    'Tata Usaha': pengaduanList.filter((p) => p.bidang === 'Tata Usaha').length,
  };

  const handleOpenStatusModal = (item: PengaduanItem) => {
    setActiveModalTicket(item);
    setNewStatusInput(item.status);
    setTindakanInput(item.tindakanPetugas || '');
    setCatatanInput('');
  };

  const handleSaveStatus = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeModalTicket) return;
    onUpdateStatus(
      activeModalTicket.nomorTiket,
      newStatusInput,
      tindakanInput.trim() || 'Telah diverifikasi dan ditindaklanjuti oleh petugas.',
      catatanInput.trim() || `Status diperbarui menjadi ${newStatusInput} oleh ${currentUser.namaLengkap}.`
    );
    setActiveModalTicket(null);
  };

  const handleTriggerEscalation = (nomorTiket: string) => {
    onSendEscalation(nomorTiket);
    setEscalatedAlert(`Notifikasi eskalasi resmi telah dikirim ke Tim Satgas Pengaduan dan Kepala Sekolah.`);
    setTimeout(() => setEscalatedAlert(null), 4000);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-24 md:pb-12 space-y-6">
      
      {/* Alert Escalation Toast */}
      {escalatedAlert && (
        <div className="p-4 bg-amber-500 text-white rounded-xl shadow-lg flex items-center justify-between text-xs sm:text-sm font-semibold animate-bounce">
          <div className="flex items-center gap-2">
            <BellRing className="w-5 h-5" />
            <span>{escalatedAlert}</span>
          </div>
          <button onClick={() => setEscalatedAlert(null)}><X className="w-4 h-4" /></button>
        </div>
      )}

      {/* Top Header Card - Apple Liquid Glass Style */}
      <div className="liquid-glass-dark rounded-3xl p-6 sm:p-8 text-white shadow-2xl flex flex-col md:flex-row md:items-center justify-between gap-4 border border-white/20">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-blue-300 uppercase tracking-wider mb-1">
            <LayoutDashboard className="w-4 h-4 text-amber-400" />
            <span>Panel Pengelolaan & Disposisi Aduan</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black tracking-tight">
            Dashboard Penanganan SMKN 6 Jember
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 mt-1">
            Masuk sebagai: <strong className="text-white">{currentUser.namaLengkap}</strong> ({currentUser.role.toUpperCase()})
          </p>
        </div>

        {/* Kepsek SLA Escalation Warning Banner */}
        {overdueReports.length > 0 && (
          <div className="bg-red-500/20 border border-red-500/40 rounded-xl p-3 sm:p-4 text-xs max-w-md">
            <div className="flex items-center gap-2 font-bold text-red-200">
              <ShieldAlert className="w-4 h-4 text-red-400 animate-pulse" />
              <span>Eskalasi SLA: {overdueReports.length} Laporan Tertunda &gt; 3 Hari</span>
            </div>
            <p className="text-red-100 text-[11px] mt-1">
              Kepala Sekolah & Admin berwenang memberikan teguran percepatan penanganan ke bidang terkait.
            </p>
          </div>
        )}
      </div>

      {/* Executive AI Assistant Banner for Kepsek & Admin */}
      {(currentUser.role === 'kepala_sekolah' || currentUser.role === 'admin') && onOpenKepsekAI && (
        <div className="relative overflow-hidden liquid-glass-card rounded-3xl p-5 sm:p-6 border border-amber-300/70 shadow-lg flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-gradient-to-r from-amber-50/90 via-white/80 to-blue-50/90 animate-fade-in">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-500 to-amber-700 p-2.5 flex items-center justify-center text-white shadow-md shadow-amber-600/25 shrink-0">
              <Bot className="w-7 h-7 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-amber-500 text-white">
                  Fitur Pimpinan
                </span>
                <span className="text-xs sm:text-sm font-bold text-slate-900">
                  Asisten AI Eksekutif Kepala Sekolah (Gemini)
                </span>
              </div>
              <p className="text-xs text-slate-600 mt-1 max-w-2xl leading-relaxed">
                Gunakan kecerdasan buatan Gemini untuk menganalisis tren pengaduan SMKN 6 Jember, menyusun draf naskah disposisi percepatan ke Waka, dan merumuskan kebijakan evaluasi mutu.
              </p>
            </div>
          </div>

          <button
            onClick={onOpenKepsekAI}
            className="px-4 py-2.5 bg-gradient-to-r from-amber-600 to-blue-900 hover:from-amber-700 hover:to-blue-950 text-white font-bold text-xs sm:text-sm rounded-xl shadow-md transition flex items-center gap-2 shrink-0 active:scale-95"
          >
            <Sparkles className="w-4 h-4 text-amber-300" />
            <span>Buka Konsultasi AI Kepsek</span>
          </button>
        </div>
      )}

      {/* Metric KPI Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {/* Total */}
        <div className="liquid-glass-card rounded-2xl p-4 sm:p-5">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
            Total Pengaduan
          </span>
          <div className="text-2xl sm:text-3xl font-black text-slate-900 mt-1">
            {totalReports}
          </div>
          <p className="text-[11px] text-slate-500 mt-1">Seluruh aspirasi terdaftar</p>
        </div>

        {/* Menunggu */}
        <div className="liquid-glass-card rounded-2xl p-4 sm:p-5">
          <span className="text-[11px] font-bold text-amber-600 uppercase tracking-wider block">
            Menunggu Verifikasi
          </span>
          <div className="text-2xl sm:text-3xl font-black text-amber-600 mt-1">
            {menungguCount}
          </div>
          <p className="text-[11px] text-slate-500 mt-1">Perlu disposisi ke bidang</p>
        </div>

        {/* Diproses */}
        <div className="liquid-glass-card rounded-2xl p-4 sm:p-5">
          <span className="text-[11px] font-bold text-blue-600 uppercase tracking-wider block">
            Sedang Ditangani
          </span>
          <div className="text-2xl sm:text-3xl font-black text-blue-600 mt-1">
            {diprosesCount}
          </div>
          <p className="text-[11px] text-slate-500 mt-1">Dalam pengerjaan fisik</p>
        </div>

        {/* Selesai / Tingkat Penyelesaian */}
        <div className="liquid-glass-card rounded-2xl p-4 sm:p-5">
          <span className="text-[11px] font-bold text-emerald-600 uppercase tracking-wider block">
            Selesai Dituntaskan
          </span>
          <div className="text-2xl sm:text-3xl font-black text-emerald-600 mt-1 flex items-baseline gap-2">
            <span>{selesaiCount}</span>
            <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
              {completionRate}%
            </span>
          </div>
          <p className="text-[11px] text-slate-500 mt-1">Tingkat kepuasan & penyelesaian</p>
        </div>
      </div>

      {/* Bidang Distribution Chart Overview */}
      <div className="liquid-glass-card rounded-3xl p-6">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 mb-3 flex items-center justify-between">
          <span>Distribusi Laporan per Bidang Sekolah</span>
          <span className="text-[11px] font-normal text-slate-400">Target SLA Penanganan: 2-3 Hari</span>
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
          {(Object.keys(bidangStats) as BidangSekolah[]).map((bidang) => {
            const count = bidangStats[bidang];
            const pct = totalReports > 0 ? Math.round((count / totalReports) * 100) : 0;
            return (
              <div 
                key={bidang}
                onClick={() => setFilterBidang(filterBidang === bidang ? 'semua' : bidang)}
                className={`p-3 rounded-xl border text-center cursor-pointer transition ${
                  filterBidang === bidang
                    ? 'border-blue-900 bg-blue-50/80 ring-2 ring-blue-900/20'
                    : 'border-slate-200 hover:border-slate-300 bg-slate-50'
                }`}
              >
                <p className="text-xs font-bold text-slate-800 truncate">{bidang}</p>
                <div className="text-xl font-black text-blue-900 my-1">{count}</div>
                <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                  <div className="bg-blue-600 h-full rounded-full" style={{ width: `${pct}%` }}></div>
                </div>
                <span className="text-[10px] text-slate-400 mt-1 block">{pct}% bagian</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Data Statistik Pengunjung Aplikasi (Khusus Kepala Sekolah & Admin) */}
      {canViewVisitorStats && (
        <div className="liquid-glass-card rounded-3xl p-5 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-blue-900">
                <BarChart3 className="w-4 h-4 text-blue-700" />
                <span>Statistik Pengunjung Aplikasi</span>
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Rekapitulasi kunjungan unik, akses harian, perangkat, dan penggunaan PWA portal.
              </p>
            </div>
            <button
              type="button"
              onClick={fetchVisitorStats}
              disabled={visitorLoading}
              className="h-9 px-3.5 rounded-full bg-white/80 hover:bg-white border border-slate-200 text-xs font-semibold text-slate-700 flex items-center gap-1.5 shadow-2xs transition self-start sm:self-auto disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${visitorLoading ? 'animate-spin' : ''}`} />
              <span>{visitorLoading ? 'Memuat...' : 'Perbarui'}</span>
            </button>
          </div>

          {visitorError ? (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
              {visitorError}
            </div>
          ) : !visitorStats ? (
            <div className="py-6 text-center text-xs text-slate-400">
              Memuat statistik pengunjung aplikasi...
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="p-4 rounded-2xl bg-blue-50/70 border border-blue-100">
                  <span className="text-[11px] font-bold text-blue-700 uppercase tracking-wider block">
                    Pengunjung Hari Ini
                  </span>
                  <div className="text-2xl font-black text-blue-950 mt-1">
                    {visitorStats.todayUnique.toLocaleString('id-ID')}
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1">
                    {visitorStats.todayHits.toLocaleString('id-ID')} total kunjungan hari ini
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-indigo-50/70 border border-indigo-100">
                  <span className="text-[11px] font-bold text-indigo-700 uppercase tracking-wider block">
                    7 Hari Terakhir
                  </span>
                  <div className="text-2xl font-black text-indigo-950 mt-1">
                    {visitorStats.last7DaysUnique.toLocaleString('id-ID')}
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1">Pengunjung unik mingguan</p>
                </div>

                <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-100">
                  <span className="text-[11px] font-bold text-emerald-700 uppercase tracking-wider block">
                    Pengunjung Bulan Ini
                  </span>
                  <div className="text-2xl font-black text-emerald-950 mt-1">
                    {visitorStats.monthUnique.toLocaleString('id-ID')}
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1">Akumulasi bulan berjalan</p>
                </div>

                <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-100">
                  <span className="text-[11px] font-bold text-amber-800 uppercase tracking-wider block">
                    Total Pengunjung Unik
                  </span>
                  <div className="text-2xl font-black text-amber-950 mt-1">
                    {visitorStats.totalUnique.toLocaleString('id-ID')}
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1">
                    {visitorStats.totalHits.toLocaleString('id-ID')} total akses • {visitorStats.pwaVisitors} via PWA
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-[1.5fr_1fr] gap-4">
                {/* 7-Day Visitor Trend */}
                <div className="p-4 rounded-2xl bg-slate-50/80 border border-slate-200/80">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                      <TrendingUp className="w-4 h-4 text-blue-700" />
                      <span>Tren Pengunjung 7 Hari Terakhir</span>
                    </span>
                    <span className="text-[10px] text-slate-400">Pengunjung unik / hari</span>
                  </div>

                  {(() => {
                    const maxDaily = Math.max(1, ...visitorStats.dailyTrend.map((d) => d.uniqueVisitors));
                    return (
                      <div className="grid grid-cols-7 gap-2 items-end h-32 pt-4">
                        {visitorStats.dailyTrend.map((day) => {
                          const heightPct = Math.max(8, Math.round((day.uniqueVisitors / maxDaily) * 100));
                          const label = new Date(`${day.date}T00:00:00`).toLocaleDateString('id-ID', {
                            day: 'numeric',
                            month: 'short'
                          });
                          return (
                            <div
                              key={day.date}
                              className="flex flex-col items-center justify-end h-full gap-1"
                              title={`${label}: ${day.uniqueVisitors} pengunjung (${day.totalHits} kunjungan)`}
                            >
                              <span className="text-[10px] font-bold text-slate-700">
                                {day.uniqueVisitors}
                              </span>
                              <div className="w-full max-w-[32px] bg-slate-200/80 rounded-lg h-20 flex items-end overflow-hidden">
                                <div
                                  className="w-full bg-gradient-to-t from-blue-900 to-blue-500 rounded-lg transition-all duration-300"
                                  style={{ height: `${day.uniqueVisitors === 0 ? 4 : heightPct}%` }}
                                />
                              </div>
                              <span className="text-[10px] text-slate-500 truncate max-w-full">
                                {label}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    );
                  })()}
                </div>

                {/* Device Distribution */}
                <div className="p-4 rounded-2xl bg-slate-50/80 border border-slate-200/80 flex flex-col justify-between space-y-3">
                  <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                    <Users className="w-4 h-4 text-blue-700" />
                    <span>Perangkat Pengunjung</span>
                  </span>

                  <div className="space-y-2.5 text-xs">
                    {[
                      { label: 'Ponsel (Mobile)', count: visitorStats.devices.mobile, icon: Smartphone, color: 'bg-blue-600' },
                      { label: 'Komputer / Laptop (PC)', count: visitorStats.devices.desktop, icon: Monitor, color: 'bg-indigo-600' },
                      { label: 'Tablet', count: visitorStats.devices.tablet, icon: Tablet, color: 'bg-emerald-600' }
                    ].map((row) => {
                      const totalDev = Math.max(
                        1,
                        visitorStats.devices.mobile + visitorStats.devices.desktop + visitorStats.devices.tablet
                      );
                      const pct = Math.round((row.count / totalDev) * 100);
                      const Icon = row.icon;
                      return (
                        <div key={row.label} className="space-y-1">
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="flex items-center gap-1.5 font-medium text-slate-700">
                              <Icon className="w-3.5 h-3.5 text-slate-500" />
                              <span>{row.label}</span>
                            </span>
                            <span className="font-bold text-slate-900">
                              {row.count} ({pct}%)
                            </span>
                          </div>
                          <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                            <div className={`h-full rounded-full ${row.color}`} style={{ width: `${pct}%` }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* Filter and Search Controls */}
      <div className="liquid-glass-card rounded-2xl p-4 sm:p-5 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        {/* Search */}
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari nomor tiket, judul masalah, atau isi..."
            className="w-full text-xs pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:ring-1 focus:ring-blue-600"
          />
        </div>

        {/* Status Filter */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 md:pb-0">
          <span className="text-xs font-semibold text-slate-500 whitespace-nowrap flex items-center gap-1">
            <Filter className="w-3.5 h-3.5" /> Status:
          </span>
          {['semua', 'menunggu', 'diverifikasi', 'diproses', 'selesai'].map((st) => (
            <button
              key={st}
              onClick={() => setFilterStatus(st)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition capitalize ${
                filterStatus === st
                  ? 'bg-blue-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* List of Complaints (Responsive Cards on Mobile, Clean Table on Desktop) */}
      <div className="liquid-glass-card rounded-3xl overflow-hidden">
        
        {/* Header Bar */}
        <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50/60 flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
            Daftar Antrean Pengaduan ({filteredList.length})
          </h3>
          <span className="text-[11px] text-slate-500">
            Terfilter: {filterBidang !== 'semua' ? `Bidang ${filterBidang}` : 'Semua Bidang'}
          </span>
        </div>

        {filteredList.length === 0 ? (
          <div className="text-center py-12 px-4 text-slate-400 text-xs sm:text-sm">
            Tidak ada pengaduan yang sesuai dengan filter yang dipilih.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredList.map((item) => {
              const overdue = isOverdue(item.createdAt, item.status);
              return (
                <div 
                  key={item.id}
                  className={`p-4 sm:p-5 hover:bg-slate-50/80 transition flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                    overdue ? 'bg-red-50/30 border-l-4 border-l-red-500' : ''
                  }`}
                >
                  {/* Left Column: Ticket, Title, Dept, Excerpt */}
                  <div className="flex-1 space-y-1.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-xs font-bold bg-slate-800 text-white px-2 py-0.5 rounded">
                        {item.nomorTiket}
                      </span>
                      <span className="text-xs font-semibold bg-blue-100 text-blue-900 px-2 py-0.5 rounded">
                        {item.bidang}
                      </span>
                      <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded ${
                        item.tingkatUrgensi === 'tinggi'
                          ? 'bg-red-100 text-red-700'
                          : item.tingkatUrgensi === 'sedang'
                          ? 'bg-amber-100 text-amber-700'
                          : 'bg-slate-100 text-slate-600'
                      }`}>
                        Urgensi: {item.tingkatUrgensi}
                      </span>
                      {overdue && (
                        <span className="text-[10px] font-bold bg-red-600 text-white px-2 py-0.5 rounded-full flex items-center gap-1">
                          <AlertTriangle className="w-3 h-3" /> SLA Lewat &gt; 3 Hari
                        </span>
                      )}
                    </div>

                    <h4 className="text-sm sm:text-base font-bold text-slate-900">
                      {item.judul}
                    </h4>

                    <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                      {item.isiPengaduan}
                    </p>

                    <div className="flex items-center gap-3 text-[11px] text-slate-400 flex-wrap">
                      <span>Pelapor: <strong className="text-slate-600">{item.namaPelapor || 'Anonim'}</strong> ({item.peranPelapor})</span>
                      <span>•</span>
                      <span>Tanggal: {new Date(item.createdAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}</span>
                      <span>•</span>
                      <span>Petugas: <strong className="text-slate-600">{item.petugasNama || 'Belum ada'}</strong></span>
                    </div>
                  </div>

                  {/* Right Column: Status & Action Buttons */}
                  <div className="flex items-center gap-2 shrink-0 self-end md:self-center">
                    
                    {/* Status Badge */}
                    <span className={`text-xs font-bold px-3 py-1.5 rounded-lg capitalize ${
                      item.status === 'selesai'
                        ? 'bg-emerald-100 text-emerald-800'
                        : item.status === 'diproses'
                        ? 'bg-blue-100 text-blue-800'
                        : item.status === 'diverifikasi'
                        ? 'bg-indigo-100 text-indigo-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}>
                      {item.status}
                    </span>

                    {/* Tindak Lanjut Button */}
                    <button
                      onClick={() => handleOpenStatusModal(item)}
                      className="px-3 py-1.5 bg-blue-900 hover:bg-blue-800 text-white rounded-lg text-xs font-semibold flex items-center gap-1 shadow-2xs transition"
                      title="Perbarui Status & Tindak Lanjut"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Update</span>
                    </button>

                    {/* Lacak / Detail Button */}
                    <button
                      onClick={() => onSelectTicketForDetail(item.nomorTiket)}
                      className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-200 rounded-lg transition"
                      title="Lihat Detail & Tanggapan"
                    >
                      <Eye className="w-4 h-4" />
                    </button>

                    {/* Tombol Eskalasi untuk Kepsek jika overdue */}
                    {overdue && (currentUser.role === 'kepala_sekolah' || currentUser.role === 'admin') && (
                      <button
                        onClick={() => handleTriggerEscalation(item.nomorTiket)}
                        className="px-2.5 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-lg text-[11px] font-bold flex items-center gap-1 transition"
                        title="Kirim Peringatan Eskalasi ke Petugas Bidang Ini"
                      >
                        <BellRing className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">Eskalasi</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* UPDATE STATUS MODAL DIALOG */}
      {activeModalTicket && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            
            <div className="flex items-start justify-between border-b border-slate-200 pb-3">
              <div>
                <span className="text-[11px] font-mono font-bold bg-slate-900 text-white px-2 py-0.5 rounded">
                  {activeModalTicket.nomorTiket}
                </span>
                <h3 className="text-base font-bold text-slate-900 mt-1">
                  Tindak Lanjut & Perbarui Status Pengaduan
                </h3>
              </div>
              <button 
                onClick={() => setActiveModalTicket(null)}
                className="text-slate-400 hover:text-slate-700 p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveStatus} className="space-y-4">
              
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Pilih Status Baru
                </label>
                <select
                  value={newStatusInput}
                  onChange={(e) => setNewStatusInput(e.target.value as StatusPengaduan)}
                  className="w-full text-xs sm:text-sm bg-slate-50 border border-slate-300 rounded-xl p-2.5 focus:ring-2 focus:ring-blue-600 focus:outline-none font-semibold text-slate-800"
                >
                  <option value="menunggu">Menunggu Verifikasi</option>
                  <option value="diverifikasi">Diverifikasi & Disposisi Bidang</option>
                  <option value="diproses">Sedang Ditangani / Dikerjakan</option>
                  <option value="selesai">Selesai Ditangani (Tutup Tiket)</option>
                  <option value="ditolak">Tolak Pengaduan (Luar Kewenangan / Palsu)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Rincian Tindakan Fisik / Solusi Petugas
                </label>
                <textarea
                  value={tindakanInput}
                  onChange={(e) => setTindakanInput(e.target.value)}
                  rows={3}
                  placeholder="Contoh: Teknisi Sarpras telah mengganti proyektor cadangan dan memasang kabel converter baru..."
                  className="w-full text-xs sm:text-sm bg-slate-50 border border-slate-300 rounded-xl p-3 focus:bg-white focus:ring-2 focus:ring-blue-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Catatan untuk Audit Trail Riwayat Status
                </label>
                <input
                  type="text"
                  value={catatanInput}
                  onChange={(e) => setCatatanInput(e.target.value)}
                  placeholder="Contoh: Suku cadang lampu proyektor telah terpasang dengan baik."
                  className="w-full text-xs bg-slate-50 border border-slate-300 rounded-lg p-2.5 focus:bg-white focus:ring-2 focus:ring-blue-600 focus:outline-none"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setActiveModalTicket(null)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg transition"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-900 hover:bg-blue-800 text-white text-xs font-bold rounded-lg shadow-sm transition flex items-center gap-1.5"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Simpan Perubahan Status</span>
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

    </div>
  );
};
