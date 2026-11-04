import { useState, useEffect } from 'react';

export function useWebPush() {
  const [permission, setPermission] = useState<NotificationPermission>('default');
  const [isSubscribed, setIsSubscribed] = useState<boolean>(false);
  const [isSupported, setIsSupported] = useState<boolean>(false);

  useEffect(() => {
    if (typeof window !== 'undefined' && 'Notification' in window && 'serviceWorker' in navigator) {
      setIsSupported(true);
      setPermission(Notification.permission);
      const savedSub = localStorage.getItem('smkn6_pwa_push_subscribed');
      if (savedSub === 'true' && Notification.permission === 'granted') {
        setIsSubscribed(true);
      }
    }
  }, []);

  const requestSubscription = async (trackingCode?: string): Promise<boolean> => {
    if (!isSupported) {
      alert('Perangkat atau browser ini tidak mendukung Web Push Notifications secara langsung. Anda dapat memantau status secara langsung melalui menu Lacak Tiket.');
      return false;
    }

    try {
      const res = await Notification.requestPermission();
      setPermission(res);

      if (res === 'granted') {
        setIsSubscribed(true);
        localStorage.setItem('smkn6_pwa_push_subscribed', 'true');
        if (trackingCode) {
          localStorage.setItem('smkn6_last_tracked_ticket', trackingCode);
        }

        // Tampilkan konfirmasi notifikasi pertama kali dengan pesan aman
        sendLocalNotification(
          'Notifikasi Pengaduan SMKN 6 Aktif',
          'Anda akan menerima pemberitahuan setiap ada pembaruan status penanganan laporan.',
          '/assets/icons/icon-192.png'
        );
        return true;
      }
    } catch (err) {
      console.warn('[WebPush] Error requesting permission:', err);
    }
    return false;
  };

  const unsubscribe = () => {
    setIsSubscribed(false);
    localStorage.removeItem('smkn6_pwa_push_subscribed');
  };

  const sendLocalNotification = (title: string, body: string, icon = '/assets/icons/icon-192.png') => {
    if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
      try {
        if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
          navigator.serviceWorker.ready.then((reg) => {
            reg.showNotification(title, {
              body,
              icon,
              badge: '/assets/icons/icon-192.png',
              tag: 'smkn6-update-' + Date.now(),
              vibrate: [100, 50, 100]
            } as NotificationOptions);
          });
        } else {
          new Notification(title, { body, icon });
        }
      } catch (e) {
        console.warn('Native notification fallback error:', e);
      }
    }
  };

  return {
    isSupported,
    permission,
    isSubscribed,
    requestSubscription,
    unsubscribe,
    sendLocalNotification
  };
}
