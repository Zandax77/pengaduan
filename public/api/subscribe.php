<?php
/**
 * api/subscribe.php
 * Endpoint REST API untuk registrasi Web Push Subscription PWA
 * Digunakan oleh Service Worker & usePWAInstall pada Android / iOS Safari
 */

header('Content-Type: application/json; charset=UTF-8');
header('X-Content-Type-Options: nosniff');

require_once __DIR__ . '/../../app/Services/WebPushService.php';

// Pastikan method adalah POST atau DELETE
$method = $_SERVER['REQUEST_METHOD'];

if (!in_array($method, ['POST', 'DELETE'])) {
    http_response_code(405);
    echo json_encode(['status' => 'error', 'message' => 'Metode HTTP tidak diizinkan.']);
    exit;
}

// Konfigurasi Database PDO (Sesuaikan kredensial di server Anda)
$dbHost = getenv('DB_HOST') ?: '127.0.0.1';
$dbName = getenv('DB_NAME') ?: 'pengaduan_smkn6';
$dbUser = getenv('DB_USER') ?: 'root';
$dbPass = getenv('DB_PASS') ?: '';

try {
    $pdo = new PDO("mysql:host={$dbHost};dbname={$dbName};charset=utf8mb4", $dbUser, $dbPass, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    ]);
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
