<?php
/**
 * WebPushService.php
 * Layanan Web Push Notification PWA SMKN 6 Jember
 * Kompatibel dengan PHP Native 7.4 - 8.3 & Composer minishlink/web-push
 */

namespace App\Services;

use Minishlink\WebPush\WebPush;
use Minishlink\WebPush\Subscription;

class WebPushService
{
    private $pdo;
    private $vapidKeys;

    public function __construct(\PDO $pdo)
    {
        $this->pdo = $pdo;
        // Kunci VAPID (Simpan di file konfigurasi .env / config.php rahasia)
        $this->vapidKeys = [
            'VAPID' => [
                'subject' => 'mailto:pengaduan@smkn6jember.sch.id',
                'publicKey' => getenv('VAPID_PUBLIC_KEY') ?: 'BEl62iUYgUivxIkv69yViEuiBIa-Ib9-SkvMeAtA3LFgDZKrxZJjSPO4hCEFiTWh6Zv9bN_8Q7ZpYmE1jQ1z5A=',
                'privateKey' => getenv('VAPID_PRIVATE_KEY') ?: 'YOUR_VAPID_PRIVATE_KEY_HERE',
            ],
        ];
    }

    /**
     * Simpan langganan Web Push baru ke database MySQL
     */
    public function subscribe(string $endpoint, string $p256dh, string $auth, ?int $userId = null, ?string $trackingCode = null, ?string $deviceInfo = null): bool
    {
        // Cegah duplikasi subscription dengan ON DUPLICATE KEY UPDATE
        $sql = "INSERT INTO push_subscriptions 
                (endpoint, public_key, auth_token, user_id, tracking_code, device_info, created_at, updated_at) 
                VALUES (:endpoint, :p256dh, :auth, :user_id, :tracking_code, :device_info, NOW(), NOW())
                ON DUPLICATE KEY UPDATE 
                public_key = :p256dh, 
                auth_token = :auth, 
                user_id = :user_id,
                tracking_code = :tracking_code,
                updated_at = NOW()";

        $stmt = $this->pdo->prepare($sql);
        return $stmt->execute([
            ':endpoint' => $endpoint,
            ':p256dh' => $p256dh,
            ':auth' => $auth,
            ':user_id' => $userId,
            ':tracking_code' => $trackingCode,
            ':device_info' => $deviceInfo
        ]);
    }

    /**
     * Hapus langganan jika pengguna menonaktifkan notifikasi
     */
    public function unsubscribe(string $endpoint): bool
    {
        $stmt = $this->pdo->prepare("DELETE FROM push_subscriptions WHERE endpoint = :endpoint");
        return $stmt->execute([':endpoint' => $endpoint]);
    }

    /**
     * Kirim notifikasi aman ke petugas berdasarkan peran/bidang
     * ATURAN KEAMANAN: Pesan bersifat umum, tidak membocorkan identitas pelapor atau rincian rahasia di layar kunci.
     */
    public function notifyOfficers(string $bidang = 'Sarpras', string $tipeAduan = 'Fasilitas'): array
    {
        $payload = json_encode([
            'title' => 'Tugas Pengaduan Baru - SMKN 6 Jember',
            'body' => 'Ada laporan baru yang memerlukan verifikasi bidang ' . htmlspecialchars($bidang) . '.',
            'url' => '/dashboard'
        ]);

        // Cari subscriptions untuk petugas di bidang ini
        $stmt = $this->pdo->prepare("
            SELECT s.* FROM push_subscriptions s
            JOIN users u ON s.user_id = u.id
            WHERE u.role = 'petugas' AND (u.bidang = :bidang OR u.bidang = 'Semua')
        ");
        $stmt->execute([':bidang' => $bidang]);
        $subscriptions = $stmt->fetchAll(\PDO::FETCH_ASSOC);

        return $this->dispatchNotifications($subscriptions, $payload);
    }

    /**
     * Notifikasi eskalasi ke Kepala Sekolah jika laporan belum diproses > 3 hari
     */
    public function notifyPrincipalEscalation(string $nomorTiket): array
    {
        $payload = json_encode([
            'title' => 'Eskalasi Pengaduan SMKN 6 Jember',
            'body' => 'Perhatian: Terdapat laporan pengaduan yang belum ditindaklanjuti lebih dari 3 hari kerja.',
            'url' => '/dashboard'
        ]);

        $stmt = $this->pdo->prepare("
            SELECT s.* FROM push_subscriptions s
            JOIN users u ON s.user_id = u.id
            WHERE u.role = 'kepala_sekolah'
        ");
        $stmt->execute();
        $subscriptions = $stmt->fetchAll(\PDO::FETCH_ASSOC);

        return $this->dispatchNotifications($subscriptions, $payload);
    }

    /**
     * Kirim notifikasi pembaruan status ke pelapor berdasarkan kode tiket
     */
    public function notifyReporterStatusUpdate(string $trackingCode, string $statusLabel): array
    {
        $payload = json_encode([
            'title' => 'Pembaruan Tiket Pengaduan SMKN 6 Jember',
            'body' => 'Status pengaduan Anda saat ini telah diperbarui menjadi: ' . $statusLabel . '.',
            'url' => '/?lacak=' . urlencode($trackingCode)
        ]);

        $stmt = $this->pdo->prepare("
            SELECT * FROM push_subscriptions 
            WHERE tracking_code = :tracking_code
        ");
        $stmt->execute([':tracking_code' => $trackingCode]);
        $subscriptions = $stmt->fetchAll(\PDO::FETCH_ASSOC);

        return $this->dispatchNotifications($subscriptions, $payload);
    }

    /**
     * Eksekusi pengiriman menggunakan Minishlink\WebPush
     * Membersihkan token yang kadaluwarsa (HTTP 404/410)
     */
    private function dispatchNotifications(array $subscriptions, string $payload): array
    {
        if (empty($subscriptions)) {
            return ['sent' => 0, 'failed' => 0];
        }

        if (!class_exists('Minishlink\WebPush\WebPush')) {
            // Fallback logging jika pustaka composer belum diinstal
            error_log('[WebPushService] Composer minishlink/web-push belum terpasang. Jalankan composer require minishlink/web-push');
            return ['sent' => 0, 'failed' => 0, 'warning' => 'Library minishlink/web-push diperlukan untuk pengiriman VAPID nyata.'];
        }

        $webPush = new WebPush($this->vapidKeys);
        $webPush->setReuseVAPIDHeaders(true);

        foreach ($subscriptions as $sub) {
            $subscription = Subscription::create([
                'endpoint' => $sub['endpoint'],
                'publicKey' => $sub['public_key'],
                'authToken' => $sub['auth_token'],
            ]);
            $webPush->queueNotification($subscription, $payload);
        }

        $sentCount = 0;
        $failedEndpoints = [];

        foreach ($webPush->flush() as $report) {
            $endpoint = $report->getRequest()->getUri()->__toString();
            if ($report->isSuccess()) {
                $sentCount++;
            } else {
                // Jika error 410 (Gone) atau 404 (Not Found), langganan sudah tidak berlaku di browser
                if ($report->isSubscriptionExpired()) {
                    $failedEndpoints[] = $endpoint;
                }
            }
        }

        // Hapus subscription yang sudah tidak valid dari database MySQL
        if (!empty($failedEndpoints)) {
            $inPlaceholders = implode(',', array_fill(0, count($failedEndpoints), '?'));
            $delStmt = $this->pdo->prepare("DELETE FROM push_subscriptions WHERE endpoint IN ($inPlaceholders)");
            $delStmt->execute($failedEndpoints);
        }

        return [
            'sent' => $sentCount,
            'expired_cleaned' => count($failedEndpoints)
        ];
    }
}
