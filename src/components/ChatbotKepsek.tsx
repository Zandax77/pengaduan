import React, { useState, useRef, useEffect } from 'react';
import { 
  Bot, 
  Send, 
  Sparkles, 
  Trash2, 
  Copy, 
  Check, 
  Cpu, 
  Zap, 
  FileText, 
  BarChart3, 
  ShieldAlert, 
  RefreshCw,
  Building,
  GraduationCap,
  MessageSquare
} from 'lucide-react';
import { PengaduanItem, UserSession, SchoolBranding } from '../types/pengaduan';
import { soundEffects } from '../utils/audio';

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: string;
}

interface ChatbotKepsekProps {
  pengaduanList: PengaduanItem[];
  currentUser: UserSession;
  branding: SchoolBranding;
  onOpenLoginModal?: () => void;
}

const PRESET_PROMPTS = [
  {
    icon: BarChart3,
    title: 'Ringkasan Eksekutif & Isu Kritis',
    prompt: 'Tolong buatkan ringkasan eksekutif laporan pengaduan minggu ini. Sorot isu yang berurgensi tinggi dan berpotensi mengganggu KBM di SMKN 6 Jember.'
  },
  {
    icon: FileText,
    title: 'Draf Disposisi Resmi Waka',
    prompt: 'Buatkan draf naskah disposisi Kepala Sekolah kepada Waka Sarpras dan Waka Kesiswaan untuk mempercepat penyelesaian laporan fasilitas yang tertunda.'
  },
  {
    icon: ShieldAlert,
    title: 'Evaluasi Penanganan Bullying/BK',
    prompt: 'Bagaimana analisis dan rekomendasi langkah Kepala Sekolah terhadap laporan bimbingan konseling/perundungan di lingkungan sekolah agar siswa merasa aman?'
  },
  {
    icon: Building,
    title: 'Draf Laporan ke Cabang Dinas',
    prompt: 'Bantu saya menyusun draf memo evaluasi pelayanan publik sekolah untuk dilaporkan ke Cabang Dinas Pendidikan Jawa Timur Wilayah Jember.'
  }
];

const buildWelcomeText = (schoolName: string, principalName: string) => {
  const sapaan = principalName ? `Kepala Sekolah ${principalName}` : 'Kepala Sekolah';
  return `Selamat datang ${sapaan} di **Ruang Asisten AI Eksekutif ${schoolName}**.\n\nSaya didukung oleh model Google Gemini dengan data situasi pengaduan sekolah terkini. Saya siap mendampingi Kepala Sekolah dalam:\n- 📊 Merangkum tren pengaduan & evaluasi mutu sarpras/kesiswaan\n- 📝 Menyusun naskah disposisi resmi ke jajaran Wakil Kepala Sekolah\n- 🛡️ Mitigasi risiko reputasi sekolah & penanganan isu sensitif\n- 🏛️ Perumusan draf kebijakan strategis dan laporan ke Cabang Dinas Pendidikan.\n\nSilakan pilih topik cepat di bawah atau ajukan pertanyaan spesifik yang ingin dikonsultasikan.`;
};

export const ChatbotKepsek: React.FC<ChatbotKepsekProps> = ({
  pengaduanList,
  currentUser,
  branding,
  onOpenLoginModal
}) => {
  const [selectedModel, setSelectedModel] = useState<'gemini-3.6-flash' | 'gemini-3.5-flash-lite' | 'gemini-3.8-flash'>('gemini-3.6-flash');
  const [inputMessage, setInputMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [fetchedPrincipalName, setFetchedPrincipalName] = useState('');
  const [pendingRetryMessages, setPendingRetryMessages] = useState<ChatMessage[] | null>(null);

  const principalName = (
    (currentUser.role === 'kepala_sekolah' ? currentUser.namaLengkap : '') ||
    branding.namaKepalaSekolah ||
    fetchedPrincipalName
  ).trim();

  const kepsekLabel = principalName ? `Kepala Sekolah (${principalName})` : 'Kepala Sekolah';
  const userSenderLabel =
    currentUser.role === 'kepala_sekolah'
      ? kepsekLabel
      : currentUser.namaLengkap?.trim() || 'Administrator';

  useEffect(() => {
    if (currentUser.role !== 'admin' && currentUser.role !== 'kepala_sekolah') return;
    if (currentUser.role === 'kepala_sekolah' && currentUser.namaLengkap.trim()) return;
    if (branding.namaKepalaSekolah?.trim()) return;

    let cancelled = false;
    fetch('/api/kepsek/profile', { credentials: 'include' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data?.namaLengkap) {
          setFetchedPrincipalName(String(data.namaLengkap).trim());
        }
      })
      .catch(() => undefined);

    return () => {
      cancelled = true;
    };
  }, [currentUser.role, currentUser.namaLengkap, branding.namaKepalaSekolah]);

  // Persistent Chat History for Kepsek
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    const initialPrincipal = (
      (currentUser.role === 'kepala_sekolah' ? currentUser.namaLengkap : '') ||
      branding.namaKepalaSekolah ||
      ''
    ).trim();
    try {
      const saved = localStorage.getItem('smkn6_kepsek_chat_history');
      if (saved) {
        const parsed = JSON.parse(saved) as ChatMessage[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed.map((m) =>
            m.id === 'msg-welcome' || m.text.includes('Selamat datang Bapak Kepala Sekolah')
              ? { ...m, text: buildWelcomeText(branding.namaSekolah, initialPrincipal) }
              : m
          );
        }
      }
    } catch (e) {
      console.warn('Failed to load chat history:', e);
    }
    return [
      {
        id: 'msg-welcome',
        role: 'model',
        text: buildWelcomeText(branding.namaSekolah, initialPrincipal),
        timestamp: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
      }
    ];
  });

  useEffect(() => {
    setMessages((prev) => {
      const nextWelcome = buildWelcomeText(branding.namaSekolah, principalName);
      let changed = false;
      const updated = prev.map((m) => {
        if (m.id === 'msg-welcome' && m.text !== nextWelcome) {
          changed = true;
          return { ...m, text: nextWelcome };
        }
        return m;
      });
      return changed ? updated : prev;
    });
  }, [branding.namaSekolah, principalName]);

  const chatEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Auto scroll to bottom
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  // Persist chat to local storage
  useEffect(() => {
    try {
      localStorage.setItem('smkn6_kepsek_chat_history', JSON.stringify(messages));
    } catch (e) {
      console.warn('Failed to save chat history:', e);
    }
  }, [messages]);

  // Calculate real-time context summary from pengaduanList
  const buildComplaintsContext = () => {
    const total = pengaduanList.length;
    const menunggu = pengaduanList.filter(p => p.status === 'menunggu').length;
    const diproses = pengaduanList.filter(p => p.status === 'diproses' || p.status === 'diverifikasi').length;
    const selesai = pengaduanList.filter(p => p.status === 'selesai').length;
    const urgensiTinggi = pengaduanList.filter(p => p.tingkatUrgensi === 'tinggi');

    const summaryPerBidang = pengaduanList.reduce((acc, curr) => {
      acc[curr.bidang] = (acc[curr.bidang] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const sampleReports = pengaduanList.slice(0, 5).map(p => 
      `- [${p.nomorTiket}] ${p.judul} (Bidang: ${p.bidang}, Urgensi: ${p.tingkatUrgensi}, Status: ${p.status}, Lokasi: ${p.lokasiKejadian})`
    ).join('\n');

    return `Total Pengaduan: ${total} laporan.
Status: Menunggu (${menunggu}), Diproses/Diverifikasi (${diproses}), Selesai (${selesai}).
Distribusi Bidang: ${Object.entries(summaryPerBidang).map(([k, v]) => `${k}: ${v}`).join(', ')}.
Jumlah Aduan Kritis/Tinggi: ${urgensiTinggi.length} laporan.
Contoh Pengaduan Terkini:
${sampleReports}`;
  };

  const requestAiReply = async (conversation: ChatMessage[]) => {
    setErrorMessage(null);
    setLoading(true);
    setPendingRetryMessages(null);

    try {
      const complaintsContext = buildComplaintsContext();
      const nonWelcome = conversation.filter(
        (m) => m.id !== 'msg-welcome' && !m.id.startsWith('welcome-')
      );
      const firstUserIndex = nonWelcome.findIndex((m) => m.role === 'user');
      const historyPayload = (firstUserIndex >= 0 ? nonWelcome.slice(firstUserIndex) : nonWelcome).map((m) => ({
        role: m.role,
        text: m.text
      }));

      const res = await fetch('/api/gemini/chat', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: historyPayload,
          model: selectedModel,
          complaintsContext,
          systemInstruction: `Anda adalah Asisten Eksekutif Kepala Sekolah ${branding.namaSekolah} (${branding.namaSingkat}).
Karakter Anda:
- Penasihat manajemen pendidikan kejuruan senior, berwibawa, bijaksana, analitis, dan solutif.
- Anda menyapa Kepala Sekolah dengan hormat menggunakan jabatan atau namanya (${kepsekLabel}, tanpa menggunakan sapaan bergender seperti "Bapak" atau "Ibu").
- Format jawaban Anda sangat terstruktur dengan tajuk/poin bernomor, rekomendasi operasional konkret, dan naskah disposisi siap pakai bila diminta.
- Rujukan Anda mengacu pada situasi nyata di lingkungan ${branding.namaSekolah} dan regulasi vokasi Kemendikbudristek/Dinas Pendidikan Jawa Timur.`
        })
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error || `Server merespons kode status ${res.status}`);
      }

      const data = await res.json();
      const aiReply = data.reply || 'Maaf, belum ada tanggapan yang dihasilkan.';

      const aiMsg: ChatMessage = {
        id: `ai-${Date.now()}`,
        role: 'model',
        text: aiReply,
        timestamp: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
      };

      setMessages((prev) => [...prev, aiMsg]);
      soundEffects.playNotificationChime();
    } catch (err: unknown) {
      console.error('Chatbot error:', err);
      const msg = err instanceof Error ? err.message : 'Terjadi kendala jaringan saat menghubungi AI.';
      setErrorMessage(msg);
      setPendingRetryMessages(conversation);
    } finally {
      setLoading(false);
    }
  };

  const handleSendMessage = async (textToSend?: string) => {
    const content = (textToSend || inputMessage).trim();
    if (!content || loading) return;

    const userMsg: ChatMessage = {
      id: `usr-${Date.now()}`,
      role: 'user',
      text: content,
      timestamp: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
    };

    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    setInputMessage('');
    await requestAiReply(newMessages);
  };

  const handleRetryLastMessage = () => {
    if (loading || !pendingRetryMessages) return;
    requestAiReply(pendingRetryMessages);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleClearChat = () => {
    if (window.confirm('Bersihkan riwayat percakapan dengan Asisten AI?')) {
      const resetMsg: ChatMessage = {
        id: `welcome-${Date.now()}`,
        role: 'model',
        text: `Riwayat percakapan telah dibersihkan. Asisten Eksekutif siap membantu konsultasi baru ${kepsekLabel}.`,
        timestamp: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
      };
      setMessages([resetMsg]);
      setErrorMessage(null);
      setPendingRetryMessages(null);
    }
  };

  if (currentUser.role === 'pelapor') {
    return (
      <div className="max-w-md mx-auto my-12 px-4 text-center animate-fade-in">
        <div className="liquid-glass-card rounded-3xl p-8 border border-white/80 shadow-2xl space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-600 flex items-center justify-center mx-auto shadow-inner">
            <Bot className="w-8 h-8 text-amber-600" />
          </div>
          <h2 className="text-xl font-bold text-slate-900">Asisten Eksekutif Kepala Sekolah</h2>
          <p className="text-xs text-slate-600 leading-relaxed">
            Fitur konsultasi berbasis Gemini AI ini khusus dirancang untuk Kepala Sekolah dan Administrator guna menganalisis ringkasan pengaduan, menyusun disposisi pimpinan, dan merumuskan kebijakan mutu {branding.namaSekolah}.
          </p>
          <button
            onClick={onOpenLoginModal}
            className="w-full py-3 px-4 bg-gradient-to-r from-blue-900 to-indigo-900 hover:from-blue-800 hover:to-indigo-800 text-white rounded-xl text-xs sm:text-sm font-bold shadow-md transition flex items-center justify-center gap-2"
          >
            <GraduationCap className="w-4 h-4 text-amber-300" />
            <span>Masuk sebagai Kepala Sekolah / Admin</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 animate-fade-in">
      
      {/* Executive Header Banner - Apple Liquid Glass Style */}
      <div className="relative overflow-hidden liquid-glass-card rounded-3xl border border-white/80 p-6 sm:p-8 shadow-xl mb-6">
        
        {/* Glow backdrop accent */}
        <div className="absolute -top-16 -right-16 w-64 h-64 bg-blue-600/15 rounded-full blur-2xl pointer-events-none"></div>
        <div className="absolute -bottom-16 -left-16 w-64 h-64 bg-indigo-500/15 rounded-full blur-2xl pointer-events-none"></div>

        <div className="relative flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-blue-900 via-indigo-900 to-blue-700 p-3 flex items-center justify-center text-white shadow-lg shadow-blue-900/30 border border-white/30 shrink-0">
              <Bot className="w-8 h-8 text-amber-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-amber-500/15 text-amber-900 border border-amber-500/30">
                  Executive Suite • Gemini AI
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-900 border border-blue-200">
                  {kepsekLabel}
                </span>
              </div>
              <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight mt-1">
                Asisten AI Eksekutif Kepala Sekolah
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                Konsultasi strategis, analisis data pengaduan {branding.namaSekolah}, draf disposisi pimpinan, dan evaluasi mutu sekolah.
              </p>
            </div>
          </div>

          {/* Model Selector & Actions */}
          <div className="flex flex-wrap items-center gap-2 self-stretch md:self-auto justify-end">
            <div className="flex items-center p-1 bg-white/70 border border-slate-200/80 rounded-2xl backdrop-blur-xs text-xs font-semibold shadow-2xs">
              <button
                type="button"
                onClick={() => setSelectedModel('gemini-3.6-flash')}
                className={`px-3 py-1.5 rounded-xl transition-all flex items-center gap-1.5 ${
                  selectedModel === 'gemini-3.6-flash'
                    ? 'bg-blue-900 text-white shadow-xs font-bold'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
                }`}
                title="Model Standar untuk Analisis Umum & Rekomendasi (Disarankan)"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                <span>Gemini 3.6 Flash</span>
              </button>

              <button
                type="button"
                onClick={() => setSelectedModel('gemini-3.5-flash-lite')}
                className={`px-3 py-1.5 rounded-xl transition-all flex items-center gap-1.5 ${
                  selectedModel === 'gemini-3.5-flash-lite'
                    ? 'bg-blue-900 text-white shadow-xs font-bold'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
                }`}
                title="Model Ringan & Respons Kilat"
              >
                <Zap className="w-3.5 h-3.5 text-cyan-400" />
                <span>Flash-Lite</span>
              </button>

              <button
                type="button"
                onClick={() => setSelectedModel('gemini-3.8-flash')}
                className={`px-3 py-1.5 rounded-xl transition-all flex items-center gap-1.5 ${
                  selectedModel === 'gemini-3.8-flash'
                    ? 'bg-blue-900 text-white shadow-xs font-bold'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
                }`}
                title="Model Terbaru untuk Analisis Kompleks"
              >
                <Cpu className="w-3.5 h-3.5 text-purple-400" />
                <span>3.8 Flash</span>
              </button>
            </div>

            <button
              onClick={handleClearChat}
              className="p-2 text-slate-500 hover:text-red-600 bg-white/60 hover:bg-red-50/80 border border-slate-200/60 rounded-xl transition"
              title="Bersihkan riwayat percakapan"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Current Data Insight Pill Strip */}
        <div className="mt-5 pt-4 border-t border-slate-200/60 flex flex-wrap items-center gap-3 text-xs text-slate-600">
          <div className="flex items-center gap-1.5 font-semibold text-slate-900">
            <GraduationCap className="w-4 h-4 text-blue-800" />
            <span>Konteks Real-Time:</span>
          </div>
          <span className="px-2.5 py-1 bg-white/60 rounded-lg border border-slate-200/60">
            Total Aduan: <strong className="text-slate-900">{pengaduanList.length}</strong>
          </span>
          <span className="px-2.5 py-1 bg-amber-50/80 rounded-lg border border-amber-200/60 text-amber-900">
            Menunggu Verifikasi: <strong className="font-bold">{pengaduanList.filter(p => p.status === 'menunggu').length}</strong>
          </span>
          <span className="px-2.5 py-1 bg-blue-50/80 rounded-lg border border-blue-200/60 text-blue-900">
            Sedang Ditangani: <strong className="font-bold">{pengaduanList.filter(p => p.status === 'diproses' || p.status === 'diverifikasi').length}</strong>
          </span>
          <span className="px-2.5 py-1 bg-emerald-50/80 rounded-lg border border-emerald-200/60 text-emerald-900">
            Telah Selesai: <strong className="font-bold">{pengaduanList.filter(p => p.status === 'selesai').length}</strong>
          </span>
        </div>
      </div>

      {/* Suggested Topic Buttons for Quick Action */}
      <div className="mb-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {PRESET_PROMPTS.map((item, idx) => {
          const IconComp = item.icon;
          return (
            <button
              key={idx}
              onClick={() => handleSendMessage(item.prompt)}
              disabled={loading}
              className="text-left p-3.5 liquid-glass rounded-2xl border border-white/70 hover:border-blue-400 hover:shadow-md transition-all group flex flex-col justify-between gap-2 active:scale-98 disabled:opacity-50"
            >
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-blue-100 text-blue-900 flex items-center justify-center shrink-0 group-hover:bg-blue-900 group-hover:text-white transition">
                  <IconComp className="w-4 h-4" />
                </div>
                <span className="text-xs font-bold text-slate-800 group-hover:text-blue-900">
                  {item.title}
                </span>
              </div>
              <p className="text-[11px] text-slate-500 line-clamp-2 leading-relaxed">
                {item.prompt}
              </p>
            </button>
          );
        })}
      </div>

      {/* Chat Thread Container - Apple Liquid Glass Scrollable Container */}
      <div className="liquid-glass-card rounded-3xl border border-white/80 shadow-2xl overflow-hidden flex flex-col h-[580px] sm:h-[640px]">
        
        {/* Messages Scrollable Area */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
          
          {messages.map((msg) => {
            const isUser = msg.role === 'user';
            return (
              <div
                key={msg.id}
                className={`flex gap-3 max-w-[92%] sm:max-w-[85%] ${
                  isUser ? 'ml-auto flex-row-reverse' : 'mr-auto'
                }`}
              >
                {/* Avatar */}
                <div
                  className={`w-9 h-9 rounded-2xl flex items-center justify-center shrink-0 border shadow-xs ${
                    isUser
                      ? 'bg-blue-900 text-white border-blue-800'
                      : 'bg-gradient-to-br from-amber-500 to-amber-600 text-white border-amber-400/40'
                  }`}
                >
                  {isUser ? (
                    <GraduationCap className="w-5 h-5 text-amber-300" />
                  ) : (
                    <Bot className="w-5 h-5 text-white" />
                  )}
                </div>

                {/* Message Bubble - Liquid Glass Styling */}
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-[11px] text-slate-500 px-1">
                    <span className="font-bold text-slate-700">
                      {isUser ? userSenderLabel : 'Asisten Eksekutif AI'}
                    </span>
                    <span>•</span>
                    <span>{msg.timestamp}</span>
                  </div>

                  <div
                    className={`p-4 rounded-2xl text-xs sm:text-sm leading-relaxed shadow-sm relative group ${
                      isUser
                        ? 'bg-gradient-to-br from-blue-900 to-indigo-950 text-white rounded-tr-xs border border-blue-800/80 shadow-blue-950/20'
                        : 'bg-white/85 text-slate-800 rounded-tl-xs border border-white/80 backdrop-blur-md shadow-2xs'
                    }`}
                  >
                    {/* Formatted Text Content */}
                    <div className="whitespace-pre-wrap break-words space-y-2">
                      {msg.text}
                    </div>

                    {/* Copy Button for Model Output */}
                    {!isUser && (
                      <div className="mt-3 pt-2 border-t border-slate-200/60 flex items-center justify-end">
                        <button
                          onClick={() => handleCopy(msg.id, msg.text)}
                          className="flex items-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-blue-900 transition bg-slate-100 hover:bg-slate-200 px-2 py-1 rounded-lg"
                          title="Salin jawaban atau naskah disposisi"
                        >
                          {copiedId === msg.id ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                              <span className="text-emerald-700">Tersalin ke Clipboard</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              <span>Salin Jawaban / Disposisi</span>
                            </>
                          )}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}

          {/* Typing Indicator */}
          {loading && (
            <div className="flex gap-3 max-w-[85%] mr-auto animate-fade-in">
              <div className="w-9 h-9 rounded-2xl bg-gradient-to-br from-amber-500 to-amber-600 text-white flex items-center justify-center shrink-0 border border-amber-400/40 shadow-xs">
                <Bot className="w-5 h-5 text-white" />
              </div>
              <div className="p-4 rounded-2xl rounded-tl-xs bg-white/85 text-slate-700 border border-white/80 shadow-xs flex items-center gap-3">
                <RefreshCw className="w-4 h-4 text-blue-900 animate-spin" />
                <span className="text-xs font-semibold">
                  Menganalisis data pengaduan & merumuskan tanggapan strategis...
                </span>
              </div>
            </div>
          )}

          {/* Error Banner */}
          {errorMessage && (
            <div className="p-3 bg-red-50/90 border border-red-200 rounded-2xl text-xs text-red-700 flex items-center justify-between gap-2">
              <span>{errorMessage}</span>
              {pendingRetryMessages && (
                <button
                  type="button"
                  onClick={handleRetryLastMessage}
                  className="font-bold underline hover:text-red-900 shrink-0"
                >
                  Coba Lagi
                </button>
              )}
            </div>
          )}

          <div ref={chatEndRef} />
        </div>

        {/* Input Form Bar - Liquid Glass Dock */}
        <div className="p-4 sm:p-5 border-t border-white/60 bg-white/70 backdrop-blur-md">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage();
            }}
            className="flex items-end gap-3"
          >
            <div className="flex-1 relative">
              <textarea
                ref={textareaRef}
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Konsultasikan arahan, minta analisis tren laporan, atau draf naskah disposisi Kepala Sekolah..."
                rows={2}
                disabled={loading}
                className="w-full text-xs sm:text-sm p-3.5 bg-slate-50/80 border border-slate-300 rounded-2xl focus:bg-white focus:ring-2 focus:ring-blue-600 focus:outline-none transition resize-none placeholder:text-slate-400"
              />
            </div>

            <button
              type="submit"
              disabled={loading || !inputMessage.trim()}
              className="p-3.5 bg-gradient-to-r from-blue-900 to-indigo-900 hover:from-blue-800 hover:to-indigo-800 text-white rounded-2xl shadow-md transition disabled:opacity-40 disabled:cursor-not-allowed shrink-0 flex items-center justify-center active:scale-95"
              aria-label="Kirim Pesan"
              title="Kirim (Enter)"
            >
              {loading ? (
                <RefreshCw className="w-5 h-5 animate-spin" />
              ) : (
                <Send className="w-5 h-5 text-amber-300" />
              )}
            </button>
          </form>

          <div className="mt-2.5 flex items-center justify-between text-[11px] text-slate-500 px-1">
            <span className="flex items-center gap-1.5">
              <MessageSquare className="w-3.5 h-3.5 text-blue-800" />
              <span>Tekan <kbd className="px-1.5 py-0.5 bg-slate-200 text-slate-700 rounded font-mono text-[10px]">Enter</kbd> untuk mengirim, <kbd className="px-1.5 py-0.5 bg-slate-200 text-slate-700 rounded font-mono text-[10px]">Shift+Enter</kbd> untuk baris baru</span>
            </span>
            <span className="hidden sm:inline text-slate-400">
              Model Aktif: <strong className="text-slate-700">{selectedModel}</strong>
            </span>
          </div>
        </div>

      </div>

    </div>
  );
};
