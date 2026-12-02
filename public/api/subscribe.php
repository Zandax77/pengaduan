<?php
/**
 * api/subscribe.php
 * Endpoint REST API untuk registrasi Web Push Subscription PWA
 * Digunakan oleh Service Worker & usePWAInstall pada Android / iOS Safari
 */

require_once __DIR__ . '/_bootstrap.php';

send_security_headers();

$webPushPaths = [
    __DIR__ . '/../../app/Services/WebPushService.php',
    __DIR__ . '/../app/Services/WebPushService.php',
];
$webPushLoaded = false;
foreach ($webPushPaths as $wpPath) {
    if (is_file($wpPath)) {
        require_once $wpPath;
        $webPushLoaded = true;
        break;
    }
}
if (!$webPushLoaded) {
    json_response(['status' => 'error', 'message' => 'Layanan WebPushService.php tidak ditemukan di server.'], 500);
}

// Pastikan method adalah POST atau DELETE
$method = $_SERVER['REQUEST_METHOD'];

if (!in_array($method, ['POST', 'DELETE'])) {
    http_response_code(405);
    echo json_encode(['status' => 'error', 'message' => 'Metode HTTP tidak diizinkan.']);
    exit;
}

try {
    $pdo = get_pdo();
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(['status' => 'error', 'message' => 'Koneksi database gagal.']);
    exit;
}

$service = new \App\Services\WebPushService($pdo);
$input = json_decode(file_get_contents('php://input'), true);

if ($method === 'POST') {
    if (empty($input['endpoint']) || empty($input['keys']['p256dh']) || empty($input['keys']['auth'])) {
        http_response_code(400);
        echo json_encode(['status' => 'error', 'message' => 'Parameter langganan Web Push tidak lengkap.']);
        exit;
    }

    $endpoint = filter_var($input['endpoint'], FILTER_SANITIZE_URL);
    $p256dh = $input['keys']['p256dh'];
    $auth = $input['keys']['auth'];
    $trackingCode = !empty($input['tracking_code']) ? substr(trim($input['tracking_code']), 0, 30) : null;
    $deviceInfo = !empty($_SERVER['HTTP_USER_AGENT']) ? substr($_SERVER['HTTP_USER_AGENT'], 0, 150) : 'Web Client';

    $success = $service->subscribe($endpoint, $p256dh, $auth, null, $trackingCode, $deviceInfo);

    if ($success) {
        echo json_encode([
            'status' => 'success',
            'message' => 'Langganan notifikasi berhasil diaktifkan.',
            'tracking_code' => $trackingCode
        ]);
    } else {
        http_response_code(500);
        echo json_encode(['status' => 'error', 'message' => 'Gagal menyimpan langganan ke database.']);
    }
} elseif ($method === 'DELETE') {
    if (empty($input['endpoint'])) {
        http_response_code(400);
        echo json_encode(['status' => 'error', 'message' => 'Endpoint langganan diperlukan.']);
        exit;
    }

    $endpoint = filter_var($input['endpoint'], FILTER_SANITIZE_URL);
    $service->unsubscribe($endpoint);

    echo json_encode(['status' => 'success', 'message' => 'Langganan notifikasi berhasil dihentikan.']);
}
