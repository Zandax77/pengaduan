import React from 'react';
import { 
  X, 
  Bell, 
  CheckCheck, 
  BellRing, 
  ShieldCheck, 
  ExternalLink,
  Info,
  Clock
} from 'lucide-react';
import { InAppNotification } from '../types/pengaduan';

interface NotificationDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  notifications: InAppNotification[];
  onMarkAllAsRead: () => void;
  onSelectTicket: (ticketNumber: string) => void;
  isPushSubscribed: boolean;
  isPushSupported: boolean;
  onRequestPush: () => void;
  onUnsubscribePush: () => void;
  onSendTestPush: () => void;
}

export const NotificationDrawer: React.FC<NotificationDrawerProps> = ({
  isOpen,
  onClose,
  notifications,
  onMarkAllAsRead,
  onSelectTicket,
  isPushSubscribed,
  isPushSupported,
  onRequestPush,
  onUnsubscribePush,
  onSendTestPush
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-black/40 backdrop-blur-md animate-fade-in">
      <div className="absolute inset-y-0 right-0 max-w-full flex pl-10">
        <div className="w-screen max-w-md liquid-glass border-l border-white/70 shadow-2xl flex flex-col">
          
          {/* Header */}
          <div className="p-5 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-blue-900 text-white flex items-center justify-center">
                <Bell className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">Pusat Pemberitahuan</h3>
                <p className="text-[11px] text-slate-500">Notifikasi Penanganan Pengaduan SMKN 6</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-200"
              aria-label="Tutup"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Web Push Educational Banner (Section 7 Compliance) */}
          <div className="p-4 bg-blue-50/80 border-b border-blue-200">
            <div className="flex items-start gap-2.5">
              <BellRing className="w-5 h-5 text-blue-700 shrink-0 mt-0.5" />
              <div className="flex-1 text-xs">
                <p className="font-bold text-blue-950">
                  {isPushSubscribed ? 'Web Push Notification Aktif' : 'Aktifkan Notifikasi Layar Kunci'}
                </p>
                <p className="text-blue-900 text-[11px] mt-0.5 leading-normal">
                  {isPushSubscribed
                    ? 'Anda akan menerima pembaruan status pengaduan langsung di layar ponsel tanpa harus membuka browser.'
                    : 'Dapatkan pemberitahuan seketika saat petugas sekolah menanggapi atau memperbarui status pengaduan Anda.'}
                </p>

                <div className="mt-2.5 flex items-center gap-2">
                  {!isPushSubscribed ? (
                    <button
                      onClick={onRequestPush}
                      className="px-3 py-1.5 bg-blue-900 hover:bg-blue-800 text-white rounded-lg font-bold text-[11px] shadow-2xs transition"
                    >
                      Aktifkan Web Push
                    </button>
                  ) : (
                    <>
                      <button
                        onClick={onSendTestPush}
                        className="px-2.5 py-1 bg-white border border-blue-300 hover:bg-blue-100 text-blue-900 rounded-lg font-bold text-[11px] transition"
                      >
                        Uji Notifikasi
                      </button>
                      <button
                        onClick={onUnsubscribePush}
                        className="text-[11px] text-slate-500 hover:text-red-600 underline"
                      >
                        Nonaktifkan
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Mark All Read Action */}
          <div className="px-5 py-2.5 bg-slate-100 flex items-center justify-between text-xs text-slate-600 border-b border-slate-200">
            <span>{notifications.filter((n) => n.unread).length} belum dibaca</span>
            <button
              onClick={onMarkAllAsRead}
              className="text-blue-900 hover:underline font-semibold flex items-center gap-1"
            >
              <CheckCheck className="w-3.5 h-3.5" />
              <span>Tandai Semua Dibaca</span>
            </button>
          </div>

          {/* Notifications List */}
          <div className="flex-1 overflow-y-auto divide-y divide-slate-100 p-2">
            {notifications.length === 0 ? (
              <div className="text-center py-12 text-slate-400 text-xs">
                Belum ada pemberitahuan baru.
              </div>
            ) : (
              notifications.map((notif) => (
                <div
                  key={notif.id}
                  onClick={() => {
                    if (notif.ticketNumber) {
                      onSelectTicket(notif.ticketNumber);
                      onClose();
                    }
                  }}
                  className={`p-3.5 rounded-xl cursor-pointer transition ${
                    notif.unread ? 'bg-blue-50/60 hover:bg-blue-50' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="text-xs font-bold text-slate-900 leading-snug">
                      {notif.title}
                    </h4>
                    {notif.unread && (
                      <span className="w-2 h-2 rounded-full bg-blue-600 shrink-0 mt-1"></span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-600 mt-1 leading-relaxed">
                    {notif.body}
                  </p>
                  <div className="mt-2 flex items-center justify-between text-[10px] text-slate-400">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3" /> {notif.timestamp}
                    </span>
                    {notif.ticketNumber && (
                      <span className="font-mono font-bold text-blue-900 hover:underline">
                        Lihat Tiket →
                      </span>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Footer Note */}
          <div className="p-4 bg-slate-50 border-t border-slate-200 text-center text-[10px] text-slate-500">
            Sistem Notifikasi Pengaduan & Aspirasi SMKN 6 Jember
          </div>

        </div>
      </div>
    </div>
  );
};
