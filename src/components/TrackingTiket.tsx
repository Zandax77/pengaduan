import React, { useState } from 'react';
import { 
  Search, 
  CheckCircle2, 
  Clock, 
  AlertCircle, 
  Send, 
  User, 
  Shield, 
  FileText, 
  Calendar, 
  MapPin, 
  Bell, 
  ExternalLink,
  ChevronRight,
  MessageSquare,
  Lock,
  EyeOff
} from 'lucide-react';
import { PengaduanItem, StatusPengaduan, UserSession } from '../types/pengaduan';

interface TrackingTiketProps {
  pengaduanList: PengaduanItem[];
  initialTicketNumber?: string;
  onAddTanggapan: (ticketNumber: string, pesan: string, senderName: string, role: string) => void;
  onRequestPushForTicket: (ticketNumber: string) => void;
  currentUser: UserSession;
}

export const TrackingTiket: React.FC<TrackingTiketProps> = ({
  pengaduanList,
  initialTicketNumber,
  onAddTanggapan,
  onRequestPushForTicket,
  currentUser
}) => {
  const [ticketInput, setTicketInput] = useState(initialTicketNumber || '');
  const [selectedTicket, setSelectedTicket] = useState<PengaduanItem | null>(() => {
    if (initialTicketNumber) {
      return pengaduanList.find((p) => p.nomorTiket.toLowerCase() === initialTicketNumber.toLowerCase()) || null;
    }
    return pengaduanList[0] || null;
  });
  const [replyMessage, setReplyMessage] = useState('');
  const [searchError, setSearchError] = useState(false);

  const handleSearch = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setSearchError(false);
    const cleaned = ticketInput.trim().toUpperCase();
    const found = pengaduanList.find((p) => p.nomorTiket.toUpperCase() === cleaned);
    if (found) {
      setSelectedTicket(found);
    } else {
      setSelectedTicket(null);
      setSearchError(true);
    }
  };

  const handleQuickSelect = (ticketNum: string) => {
    setTicketInput(ticketNum);
    const found = pengaduanList.find((p) => p.nomorTiket === ticketNum);
    if (found) {
      setSelectedTicket(found);
      setSearchError(false);
    }
  };

  const handleSendReply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyMessage.trim() || !selectedTicket) return;

    const sender = currentUser.role === 'pelapor' ? (selectedTicket.sifatLaporan === 'anonim' ? 'Pelapor (Anonim)' : (selectedTicket.namaPelapor || 'Pelapor')) : currentUser.namaLengkap;
    const roleLabel = currentUser.role === 'pelapor' ? 'Pelapor' : `Petugas (${currentUser.bidang || 'Sekolah'})`;

    onAddTanggapan(selectedTicket.nomorTiket, replyMessage.trim(), sender, roleLabel);
    setReplyMessage('');
  };

  // Helper status color & progress
  const getStatusBadge = (status: StatusPengaduan) => {
    switch (status) {
      case 'menunggu':
        return <span className="bg-amber-100 text-amber-800 border border-amber-300 px-2.5 py-1 rounded-full text-xs font-bold flex items-center gap-1.5"><Clock className="w-3.5 h-3.5" /> Menunggu Verifikasi</span>;
      case 'diverifikasi':
        return <span className="bg-blue-100 text-blue-800 border border-blue-300 px-2.5 py-1 rounded-full text-xs font-bold flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5" /> Diterima & Didisposisikan</span>;
      case 'diproses':
        return <span className="bg-indigo-100 text-indigo-800 border border-indigo-300 px-2.5 py-1 rounded-full text-xs font-bold flex items-center gap-1.5"><Clock className="w-3.5 h-3.5 animate-spin" /> Sedang Ditangani</span>;
      case 'selesai':
        return <span className="bg-emerald-100 text-emerald-800 border border-emerald-300 px-2.5 py-1 rounded-full text-xs font-bold flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5" /> Selesai Ditangani</span>;
      case 'ditolak':
        return <span className="bg-red-100 text-red-800 border border-red-300 px-2.5 py-1 rounded-full text-xs font-bold flex items-center gap-1.5"><AlertCircle className="w-3.5 h-3.5" /> Laporan Ditolak</span>;
    }
  };

  // Progress steps calculation
  const getStepStatus = (stepIndex: number, currentStatus: StatusPengaduan) => {
    const statusMap: Record<StatusPengaduan, number> = {
      menunggu: 0,
      diverifikasi: 1,
      diproses: 2,
      selesai: 3,
      ditolak: -1
    };
    const currentIdx = statusMap[currentStatus];
    if (currentStatus === 'ditolak') return 'rejected';
    if (currentIdx > stepIndex) return 'complete';
    if (currentIdx === stepIndex) return 'current';
    return 'upcoming';
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 pb-24 md:pb-12 space-y-6">
      
      {/* Search Bar Header - Apple Liquid Glass Style */}
      <div className="liquid-glass-card rounded-3xl p-6 sm:p-7 space-y-4">
        <h2 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight mb-1">
          Lacak Penanganan Pengaduan Sekolah
        </h2>
        <p className="text-xs text-slate-500 mb-4">
          Masukkan kode tiket yang Anda terima saat mengirimkan pengaduan untuk melihat progres penanganan secara transparan.
        </p>

        {/* Input & Button */}
        <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={ticketInput}
              onChange={(e) => setTicketInput(e.target.value)}
              placeholder="Contoh: SMKN6-2026-F982"
              className="w-full text-xs sm:text-sm pl-10 pr-4 py-3 liquid-glass-input rounded-2xl focus:bg-white focus:ring-2 focus:ring-blue-600 focus:outline-none uppercase font-mono font-medium"
            />
          </div>
          <button
            type="submit"
            className="py-3 px-6 liquid-glass-btn text-white rounded-2xl text-xs sm:text-sm font-bold shadow-md transition flex items-center justify-center gap-2"
          >
            <Search className="w-4 h-4" />
            <span>Lacak Status</span>
          </button>
        </form>

        {/* Quick Sample Tiket Chips */}
        <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
          <span className="text-[11px] font-semibold text-slate-400 mr-1">Coba Tiket Demo:</span>
          {pengaduanList.slice(0, 4).map((p) => (
            <button
              key={p.nomorTiket}
              type="button"
              onClick={() => handleQuickSelect(p.nomorTiket)}
              className="px-2.5 py-1 bg-slate-100 hover:bg-blue-100 hover:text-blue-900 border border-slate-200 rounded-lg font-mono text-[11px] font-medium transition"
            >
              {p.nomorTiket} ({p.bidang})
            </button>
          ))}
        </div>

        {searchError && (
          <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
            <span>Nomor tiket "{ticketInput}" tidak ditemukan dalam pangkalan data. Mohon periksa kembali ejaan kode Anda.</span>
          </div>
        )}
      </div>

      {/* Ticket Result Details */}
      {selectedTicket && (
        <div className="space-y-6 animate-fade-in">
          
          {/* Main Status & Progress Stepper Card */}
          <div className="liquid-glass-card rounded-3xl p-6 sm:p-8">
            
            {/* Top Bar of Ticket */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-200 gap-3">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-mono text-xs font-bold bg-slate-900 text-white px-2.5 py-1 rounded-md">
                    {selectedTicket.nomorTiket}
                  </span>
                  <span className="text-xs font-semibold bg-blue-100 text-blue-900 px-2.5 py-1 rounded-md">
                    Bidang: {selectedTicket.bidang}
                  </span>
                  {selectedTicket.sifatLaporan === 'anonim' ? (
                    <span className="text-[11px] text-slate-500 flex items-center gap-1 bg-slate-100 px-2 py-0.5 rounded">
                      <EyeOff className="w-3 h-3" /> Anonim
                    </span>
                  ) : (
                    <span className="text-[11px] text-slate-500 flex items-center gap-1 bg-slate-100 px-2 py-0.5 rounded">
                      <Lock className="w-3 h-3" /> Rahasia
                    </span>
                  )}
                </div>
                <h3 className="text-base sm:text-xl font-bold text-slate-900 mt-2">
                  {selectedTicket.judul}
                </h3>
              </div>

              {/* Status Badge & Notification Bell Button */}
              <div className="flex items-center gap-2">
                {getStatusBadge(selectedTicket.status)}
                <button
                  onClick={() => onRequestPushForTicket(selectedTicket.nomorTiket)}
                  className="p-2 text-blue-900 hover:bg-blue-50 border border-blue-200 rounded-lg text-xs font-semibold flex items-center gap-1 transition"
                  title="Dapatkan notifikasi jika tiket ini diperbarui"
                >
                  <Bell className="w-4 h-4 text-blue-700" />
                  <span className="hidden sm:inline">Notifikasi</span>
                </button>
              </div>
            </div>

            {/* Visual Step Progress Bar (4 Tahap Penanganan Sekolah) */}
            <div className="py-6">
              <div className="grid grid-cols-4 gap-1 sm:gap-2 text-center">
                {[
                  { label: 'Terkirim', desc: 'Menunggu Tim' },
                  { label: 'Diverifikasi', desc: 'Disposisi Bidang' },
                  { label: 'Ditangani', desc: 'Tindakan Fisik' },
                  { label: 'Selesai', desc: 'Laporan Ditutup' }
                ].map((step, idx) => {
                  const state = getStepStatus(idx, selectedTicket.status);
                  return (
                    <div key={idx} className="flex flex-col items-center">
                      <div className={`w-8 h-8 sm:w-10 sm:h-10 rounded-full flex items-center justify-center font-bold text-xs sm:text-sm mb-1.5 transition-all ${
                        state === 'complete'
                          ? 'bg-emerald-600 text-white shadow-xs'
                          : state === 'current'
                          ? 'bg-blue-900 text-white ring-4 ring-blue-100'
                          : 'bg-slate-100 text-slate-400'
                      }`}>
                        {state === 'complete' ? <CheckCircle2 className="w-4 h-4 sm:w-5 sm:h-5" /> : idx + 1}
                      </div>
                      <span className={`text-[11px] sm:text-xs font-bold leading-tight ${
                        state === 'complete' || state === 'current' ? 'text-slate-900' : 'text-slate-400'
                      }`}>
                        {step.label}
                      </span>
                      <span className="text-[10px] text-slate-400 hidden sm:block">
                        {step.desc}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Description & Metadata Card */}
            <div className="bg-slate-50 rounded-xl p-4 sm:p-5 border border-slate-200 space-y-3">
              <div>
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  Rincian Pengaduan
                </span>
                <p className="text-xs sm:text-sm text-slate-800 mt-1 leading-relaxed">
                  {selectedTicket.isiPengaduan}
                </p>
              </div>

              {/* Lokasi, Tanggal, Petugas Info */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-slate-200 text-xs text-slate-600">
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-slate-400 shrink-0" />
                  <span><strong>Lokasi:</strong> {selectedTicket.lokasiKejadian}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-slate-400 shrink-0" />
                  <span><strong>Tanggal:</strong> {new Date(selectedTicket.createdAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Shield className="w-4 h-4 text-slate-400 shrink-0" />
                  <span><strong>Petugas:</strong> {selectedTicket.petugasNama || 'Belum ditugaskan'}</span>
                </div>
              </div>

              {/* Photo Evidence if uploaded */}
              {selectedTicket.buktiFoto && (
                <div className="pt-3 border-t border-slate-200">
                  <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-2">
                    Foto Bukti Kejadian
                  </span>
                  <div className="relative rounded-xl overflow-hidden max-w-sm border border-slate-300">
                    <img 
                      src={selectedTicket.buktiFoto} 
                      alt="Bukti Pengaduan" 
                      className="w-full h-48 object-cover hover:scale-105 transition duration-300"
                    />
                  </div>
                </div>
              )}

              {/* Official Action Note if exists */}
              {selectedTicket.tindakanPetugas && (
                <div className="pt-3 border-t border-slate-200 bg-blue-50/60 p-3.5 rounded-lg border-l-4 border-l-blue-700">
                  <p className="text-xs font-bold text-blue-900">
                    Tindakan Satgas / Petugas {selectedTicket.bidang}:
                  </p>
                  <p className="text-xs text-blue-950 mt-1 leading-relaxed">
                    {selectedTicket.tindakanPetugas}
                  </p>
                </div>
              )}
            </div>

          </div>

          {/* Audit Trail Timeline (Riwayat Status Perubahan) */}
          <div className="liquid-glass-card rounded-3xl p-6 sm:p-8">
            <h4 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-4 flex items-center gap-2">
              <Clock className="w-4 h-4 text-blue-700" />
              <span>Jejak Audit & Riwayat Penanganan</span>
            </h4>

            <div className="relative pl-6 space-y-5 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
              {selectedTicket.riwayatList.map((item) => (
                <div key={item.id} className="relative">
                  <div className="absolute -left-[27px] top-1 w-3.5 h-3.5 rounded-full bg-blue-600 border-2 border-white ring-2 ring-blue-100"></div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-bold text-slate-900 capitalize">
                        Status: {item.statusBaru}
                      </span>
                      <span className="text-[11px] text-slate-400">
                        • {item.tanggal}
                      </span>
                      <span className="text-[10px] bg-slate-100 text-slate-600 px-1.5 py-0.2 rounded font-medium">
                        Oleh: {item.diubahOleh}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                      {item.catatan}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Discussion & Response Thread (Tanggapan Resmi) */}
          <div className="liquid-glass-card rounded-3xl p-6 sm:p-8">
            <h4 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-3 flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-blue-700" />
              <span>Komunikasi & Tanggapan Petugas</span>
            </h4>

            {/* Conversation Bubbles */}
            <div className="space-y-3 mb-5 max-h-80 overflow-y-auto pr-1">
              {selectedTicket.tanggapanList.length === 0 ? (
                <div className="text-center py-6 bg-slate-50 rounded-xl text-xs text-slate-400">
                  Belum ada pesan tanggapan. Silakan tinggalkan pertanyaan atau konfirmasi di bawah.
                </div>
              ) : (
                selectedTicket.tanggapanList.map((t) => (
                  <div 
                    key={t.id}
                    className={`p-3.5 rounded-xl text-xs leading-relaxed ${
                      t.role.toLowerCase().includes('petugas') || t.role.toLowerCase().includes('sarpras') || t.role.toLowerCase().includes('kesiswaan')
                        ? 'bg-blue-50/80 border border-blue-200 text-blue-950'
                        : 'bg-slate-100 border border-slate-200 text-slate-800'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="font-bold text-slate-900">
                        {t.pengirimNama} <span className="text-[10px] font-normal text-slate-500">({t.role})</span>
                      </span>
                      <span className="text-[10px] text-slate-400">{t.tanggal}</span>
                    </div>
                    <p>{t.pesan}</p>
                  </div>
                ))
              )}
            </div>

            {/* Reply Input Form */}
            <form onSubmit={handleSendReply} className="flex gap-2">
              <input
                type="text"
                value={replyMessage}
                onChange={(e) => setReplyMessage(e.target.value)}
                placeholder="Tulis pesan atau pertanyaan lanjutan untuk petugas sekolah..."
                className="flex-1 text-xs sm:text-sm bg-slate-50 border border-slate-300 rounded-xl px-4 py-2.5 focus:bg-white focus:ring-2 focus:ring-blue-600 focus:outline-none"
              />
              <button
                type="submit"
                disabled={!replyMessage.trim()}
                className="py-2.5 px-4 bg-blue-900 hover:bg-blue-800 text-white rounded-xl text-xs sm:text-sm font-bold shadow-xs transition disabled:opacity-40 flex items-center gap-1.5 shrink-0"
              >
                <Send className="w-4 h-4" />
                <span className="hidden sm:inline">Kirim Tanggapan</span>
              </button>
            </form>
          </div>

        </div>
      )}

    </div>
  );
};
