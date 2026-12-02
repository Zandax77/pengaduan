<?php
/**
 * router.php
 * Router REST API PHP untuk semua endpoint `/api/*` selain skrip `.php` langsung.
 * Dipakai oleh `.htaccess` pada hosting PHP/MySQL (Hostinger hPanel).
 */

declare(strict_types=1);

require_once __DIR__ . '/_bootstrap.php';

send_security_headers();

$method = strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET');
$uriPath = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
if (preg_match('#(/api/.*)$#', $uriPath, $m)) {
    $route = rtrim($m[1], '/');
} else {
    $route = rtrim($uriPath, '/');
}

function check_login_rate_limit(): void
{
    $ip = $_SERVER['REMOTE_ADDR'] ?? 'unknown';
    $file = rtrim(sys_get_temp_dir(), DIRECTORY_SEPARATOR) . DIRECTORY_SEPARATOR . 'smkn6_login_' . sha1($ip) . '.json';
    $now = time();
    $data = ['count' => 0, 'resetAt' => $now + 900];
    if (is_file($file)) {
        $parsed = json_decode((string)@file_get_contents($file), true);
        if (is_array($parsed) && ($parsed['resetAt'] ?? 0) > $now) {
            $data = $parsed;
        }
    }
    if (($data['count'] ?? 0) >= 10) {
        json_response(['error' => 'Terlalu banyak percobaan login. Coba kembali dalam 15 menit.'], 429);
    }
    $data['count'] = (int)($data['count'] ?? 0) + 1;
    @file_put_contents($file, json_encode($data), LOCK_EX);
}

function clear_login_rate_limit(): void
{
    $ip = $_SERVER['REMOTE_ADDR'] ?? 'unknown';
    $file = rtrim(sys_get_temp_dir(), DIRECTORY_SEPARATOR) . DIRECTORY_SEPARATOR . 'smkn6_login_' . sha1($ip) . '.json';
    if (is_file($file)) {
        @unlink($file);
    }
}

function is_duplicate_entry(PDOException $e): bool
{
    return $e->getCode() === '23000' || (($e->errorInfo[1] ?? 0) === 1062);
}

if ($method === 'GET' && $route === '/api/health') {
    json_response(['status' => 'ok', 'service' => 'Portal Pengaduan SMKN 6 Jember Backend (PHP)']);
}

try {
    $pdo = get_pdo();
} catch (Throwable $e) {
    error_log('Database connection error: ' . $e->getMessage());
    json_response(['error' => 'Koneksi database MySQL gagal. Periksa konfigurasi database.'], 500);
}

if ($method === 'POST' && $route === '/api/auth/login') {
    check_login_rate_limit();
    $body = read_json_body();
    $username = strtolower(trim((string)($body['username'] ?? '')));
    $password = (string)($body['password'] ?? '');

    if ($username === '' || $password === '' || strlen($username) > 50 || strlen($password) > 200) {
        json_response(['error' => 'Username dan kata sandi wajib diisi.'], 400);
    }

    $stmt = $pdo->prepare('SELECT id, username, password_hash, nama_lengkap, role, bidang, is_active FROM users WHERE username = ? LIMIT 1');
    $stmt->execute([$username]);
    $user = $stmt->fetch();

    if (!$user || !(int)$user['is_active'] || !password_verify($password, (string)$user['password_hash'])) {
        json_response(['error' => 'Username atau kata sandi tidak valid.'], 401);
    }

    start_app_session();
    session_regenerate_id(true);
    clear_login_rate_limit();
    $public = public_user_payload($user);
    $_SESSION['user_id'] = $public['id'];
    $_SESSION['user'] = $public;
    json_response(['user' => $public]);
}

if ($method === 'GET' && $route === '/api/auth/me') {
    $user = resolve_session_user($pdo);
    json_response(['user' => $user]);
}

if ($method === 'POST' && $route === '/api/auth/logout') {
    start_app_session();
    destroy_app_session();
    json_response(['success' => true]);
}

if ($method === 'POST' && $route === '/api/auth/change-password') {
    $currentUser = require_auth($pdo);
    $body = read_json_body();
    $currentPassword = (string)($body['currentPassword'] ?? '');
    $newPassword = (string)($body['newPassword'] ?? '');

    if ($currentPassword === '' || $newPassword === '') {
        json_response(['error' => 'Kata sandi saat ini dan kata sandi baru wajib diisi.'], 400);
    }
    if (strlen($newPassword) < 10 || strlen($newPassword) > 200) {
        json_response(['error' => 'Kata sandi baru minimal 10 karakter.'], 422);
    }
    if ($currentPassword === $newPassword) {
        json_response(['error' => 'Kata sandi baru harus berbeda dari kata sandi saat ini.'], 422);
    }

    $stmt = $pdo->prepare('SELECT password_hash FROM users WHERE id = ? AND is_active = 1 LIMIT 1');
    $stmt->execute([(int)$currentUser['id']]);
    $row = $stmt->fetch();
    if (!$row || !password_verify($currentPassword, (string)$row['password_hash'])) {
        json_response(['error' => 'Kata sandi saat ini tidak sesuai.'], 401);
    }

    $nextHash = password_hash($newPassword, PASSWORD_BCRYPT, ['cost' => 12]);
    $upd = $pdo->prepare('UPDATE users SET password_hash = ? WHERE id = ?');
    $upd->execute([$nextHash, (int)$currentUser['id']]);
    json_response(['success' => true, 'message' => 'Kata sandi berhasil diperbarui.']);
}

if ($method === 'GET' && $route === '/api/access/scope') {
    $user = require_auth($pdo);
    json_response([
        'role' => $user['role'],
        'bidang' => $user['role'] === 'petugas' ? $user['bidang'] : 'Semua',
    ]);
}

if ($method === 'GET' && $route === '/api/kepsek/profile') {
    $user = require_auth($pdo);
    if (!in_array($user['role'], ['admin', 'kepala_sekolah'], true)) {
        json_response(['error' => 'Akses ditolak.'], 403);
    }
    if ($user['role'] === 'kepala_sekolah') {
        json_response(['namaLengkap' => $user['namaLengkap']]);
    }
    $stmt = $pdo->query("SELECT nama_lengkap FROM users WHERE role = 'kepala_sekolah' AND is_active = 1 ORDER BY id ASC LIMIT 1");
    $row = $stmt->fetch();
    json_response(['namaLengkap' => is_array($row) ? (string)($row['nama_lengkap'] ?? '') : '']);
}

function ensure_visitor_logs_table(PDO $pdo): void
{
    static $ready = false;
    if ($ready) {
        return;
    }
    $pdo->exec("
        CREATE TABLE IF NOT EXISTS visitor_logs (
            id BIGINT AUTO_INCREMENT PRIMARY KEY,
            visitor_token VARCHAR(64) NOT NULL,
            visit_date DATE NOT NULL,
            last_page VARCHAR(30) NOT NULL DEFAULT 'form',
            device_type ENUM('mobile', 'tablet', 'desktop') NOT NULL DEFAULT 'desktop',
            is_pwa TINYINT(1) NOT NULL DEFAULT 0,
            hit_count INT NOT NULL DEFAULT 1,
            first_seen_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            last_seen_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            UNIQUE KEY uniq_visitor_day (visitor_token, visit_date),
            INDEX idx_visit_date (visit_date)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    ");
    $ready = true;
}

if ($method === 'POST' && $route === '/api/analytics/visit') {
    ensure_visitor_logs_table($pdo);
    $body = read_json_body();
    $rawToken = trim((string)($body['visitorToken'] ?? ''));
    if (!preg_match('/^[a-zA-Z0-9_-]{8,64}$/', $rawToken)) {
        json_response(['error' => 'Token pengunjung tidak valid.'], 400);
    }
    $rawPage = substr(trim((string)($body['page'] ?? 'form')), 0, 30) ?: 'form';
    $rawDevice = trim((string)($body['deviceType'] ?? 'desktop'));
    $deviceType = in_array($rawDevice, ['mobile', 'tablet', 'desktop'], true) ? $rawDevice : 'desktop';
    $isPwa = !empty($body['isPwa']) ? 1 : 0;

    $stmt = $pdo->prepare("
        INSERT INTO visitor_logs (visitor_token, visit_date, last_page, device_type, is_pwa, hit_count)
        VALUES (?, CURDATE(), ?, ?, ?, 1)
        ON DUPLICATE KEY UPDATE
            hit_count = hit_count + 1,
            last_page = VALUES(last_page),
            device_type = VALUES(device_type),
            is_pwa = GREATEST(is_pwa, VALUES(is_pwa)),
            last_seen_at = CURRENT_TIMESTAMP
    ");
    $stmt->execute([$rawToken, $rawPage, $deviceType, $isPwa]);
    json_response(['success' => true]);
}

if ($method === 'GET' && $route === '/api/analytics/visitors') {
    $user = require_auth($pdo);
    if (!in_array($user['role'], ['admin', 'kepala_sekolah'], true)) {
        json_response(['error' => 'Statistik pengunjung hanya tersedia untuk Kepala Sekolah dan Administrator.'], 403);
    }
    ensure_visitor_logs_table($pdo);

    $summaryStmt = $pdo->query("
        SELECT
            COALESCE(SUM(CASE WHEN visit_date = CURDATE() THEN 1 ELSE 0 END), 0) AS todayUnique,
            COALESCE(SUM(CASE WHEN visit_date = CURDATE() THEN hit_count ELSE 0 END), 0) AS todayHits,
            COUNT(DISTINCT CASE WHEN visit_date >= DATE_SUB(CURDATE(), INTERVAL 6 DAY) THEN visitor_token END) AS last7DaysUnique,
            COUNT(DISTINCT CASE WHEN YEAR(visit_date) = YEAR(CURDATE()) AND MONTH(visit_date) = MONTH(CURDATE()) THEN visitor_token END) AS monthUnique,
            COUNT(DISTINCT visitor_token) AS totalUnique,
            COALESCE(SUM(hit_count), 0) AS totalHits,
            COUNT(DISTINCT CASE WHEN is_pwa = 1 THEN visitor_token END) AS pwaVisitors
        FROM visitor_logs
    ");
    $summary = $summaryStmt->fetch() ?: [];

    $deviceStmt = $pdo->query("SELECT device_type, COUNT(DISTINCT visitor_token) AS total FROM visitor_logs GROUP BY device_type");
    $devices = ['mobile' => 0, 'tablet' => 0, 'desktop' => 0];
    foreach ($deviceStmt->fetchAll() as $row) {
        $type = (string)($row['device_type'] ?? '');
        if (isset($devices[$type])) {
            $devices[$type] = (int)($row['total'] ?? 0);
        }
    }

    $trendStmt = $pdo->query("
        SELECT DATE_FORMAT(visit_date, '%Y-%m-%d') AS d, COUNT(*) AS uniqueVisitors, COALESCE(SUM(hit_count), 0) AS totalHits
        FROM visitor_logs
        WHERE visit_date >= DATE_SUB(CURDATE(), INTERVAL 6 DAY)
        GROUP BY visit_date
        ORDER BY visit_date ASC
    ");
    $trendMap = [];
    foreach ($trendStmt->fetchAll() as $row) {
        $trendMap[(string)$row['d']] = [
            'uniqueVisitors' => (int)($row['uniqueVisitors'] ?? 0),
            'totalHits' => (int)($row['totalHits'] ?? 0),
        ];
    }

    $baseDateStr = (string)$pdo->query("SELECT DATE_FORMAT(CURDATE(), '%Y-%m-%d')")->fetchColumn();
    $baseTs = $baseDateStr !== '' ? strtotime($baseDateStr) : time();
    $dailyTrend = [];
    for ($i = 6; $i >= 0; $i--) {
        $key = date('Y-m-d', strtotime("-{$i} days", $baseTs));
        $dailyTrend[] = [
            'date' => $key,
            'uniqueVisitors' => $trendMap[$key]['uniqueVisitors'] ?? 0,
            'totalHits' => $trendMap[$key]['totalHits'] ?? 0,
        ];
    }

    json_response([
        'todayUnique' => (int)($summary['todayUnique'] ?? 0),
        'todayHits' => (int)($summary['todayHits'] ?? 0),
        'last7DaysUnique' => (int)($summary['last7DaysUnique'] ?? 0),
        'monthUnique' => (int)($summary['monthUnique'] ?? 0),
        'totalUnique' => (int)($summary['totalUnique'] ?? 0),
        'totalHits' => (int)($summary['totalHits'] ?? 0),
        'pwaVisitors' => (int)($summary['pwaVisitors'] ?? 0),
        'devices' => $devices,
        'dailyTrend' => $dailyTrend,
    ]);
}

if ($method === 'GET' && $route === '/api/admin/users') {
    require_admin($pdo);
    $stmt = $pdo->query('SELECT id, username, nama_lengkap, role, bidang, email, telepon, is_active, created_at FROM users ORDER BY nama_lengkap');
    $rows = $stmt->fetchAll();
    $users = array_map(static function ($u) {
        $u['id'] = (int)$u['id'];
        $u['is_active'] = (bool)$u['is_active'];
        return $u;
    }, $rows);
    json_response(['users' => $users]);
}

if ($method === 'POST' && $route === '/api/admin/users') {
    require_admin($pdo);
    $body = read_json_body();
    try {
        $id = insert_user_account($pdo, $body);
        json_response(['success' => true, 'id' => $id], 201);
    } catch (InvalidArgumentException $e) {
        json_response(['error' => $e->getMessage()], $e->getCode() ?: 422);
    } catch (PDOException $e) {
        if (is_duplicate_entry($e)) {
            json_response(['error' => 'Username sudah digunakan.'], 409);
        }
        error_log($e->getMessage());
        json_response(['error' => 'Gagal membuat akun.'], 500);
    }
}

if ($method === 'POST' && $route === '/api/admin/users/bulk') {
    require_admin($pdo);
    $body = read_json_body();
    $items = $body['users'] ?? [];
    if (!is_array($items) || count($items) === 0) {
        json_response(['error' => 'Daftar pengguna CSV kosong.'], 400);
    }
    if (count($items) > 200) {
        json_response(['error' => 'Maksimal 200 akun per unggahan.'], 422);
    }

    $created = 0;
    $errors = [];
    foreach ($items as $idx => $item) {
        $label = is_array($item) && !empty($item['username']) ? (string)$item['username'] : 'baris ' . ($idx + 1);
        if (!is_array($item)) {
            $errors[] = "{$label}: Format baris tidak valid";
            continue;
        }
        try {
            insert_user_account($pdo, $item);
            $created++;
        } catch (InvalidArgumentException $e) {
            $errors[] = "{$label}: " . $e->getMessage();
        } catch (PDOException $e) {
            if (is_duplicate_entry($e)) {
                $errors[] = "{$label}: Username sudah digunakan";
            } else {
                $errors[] = "{$label}: Gagal menyimpan";
            }
        }
    }

    if ($created === 0) {
        json_response(['error' => $errors[0] ?? 'Tidak ada akun yang berhasil dibuat.', 'errors' => $errors], 422);
    }

    json_response(['success' => true, 'created' => $created, 'errors' => $errors], 201);
}

if ($method === 'PUT' && preg_match('#^/api/admin/users/(\d+)$#', $route, $m)) {
    $currentUser = require_admin($pdo);
    $id = (int)$m[1];
    $body = read_json_body();

    $namaLengkap = trim((string)($body['namaLengkap'] ?? ''));
    $role = isset($body['role']) ? trim((string)$body['role']) : null;
    $bidang = isset($body['bidang']) ? trim((string)$body['bidang']) : null;
    $email = array_key_exists('email', $body) && $body['email'] !== null ? trim((string)$body['email']) : null;
    $telepon = array_key_exists('telepon', $body) && $body['telepon'] !== null ? trim((string)$body['telepon']) : null;
    $isActive = $body['isActive'] ?? true;
    $password = (string)($body['password'] ?? '');

    if ($id < 1) {
        json_response(['error' => 'ID pengguna tidak valid.'], 400);
    }
    if ($role !== null && !valid_role($role)) {
        json_response(['error' => 'Peran tidak valid.'], 422);
    }
    if ($bidang !== null && !valid_bidang($bidang)) {
        json_response(['error' => 'Bidang tidak valid.'], 422);
    }

    $stmt = $pdo->prepare('SELECT id, role FROM users WHERE id = ? LIMIT 1');
    $stmt->execute([$id]);
    $found = $stmt->fetch();
    if (!$found) {
        json_response(['error' => 'Pengguna tidak ditemukan.'], 404);
    }

    if ($id === (int)$currentUser['id'] && $isActive === false) {
        json_response(['error' => 'Administrator tidak dapat menonaktifkan akunnya sendiri.'], 422);
    }
    if ($found['role'] === 'admin' && $isActive === false) {
        $adminCount = (int)$pdo->query("SELECT COUNT(*) FROM users WHERE role = 'admin' AND is_active = 1")->fetchColumn();
        if ($adminCount <= 1) {
            json_response(['error' => 'Akun administrator aktif terakhir tidak boleh dinonaktifkan.'], 422);
        }
    }

    $nextRole = $role ?: $found['role'];
    $nextBidang = $bidang ?: ($nextRole === 'petugas' ? 'Sarpras' : 'Semua');
    if ($nextRole === 'petugas' && $nextBidang === 'Semua') {
        json_response(['error' => 'Petugas wajib memiliki satu bidang.'], 422);
    }
    if ($nextRole !== 'petugas' && $nextBidang !== 'Semua') {
        json_response(['error' => 'Admin dan Kepala Sekolah harus memiliki bidang Semua.'], 422);
    }

    $nameLen = function_exists('mb_strlen') ? mb_strlen($namaLengkap) : strlen($namaLengkap);
    if ($namaLengkap === '' || $nameLen > 100) {
        json_response(['error' => 'Nama lengkap tidak valid.'], 422);
    }

    $fields = ['nama_lengkap = ?', 'role = ?', 'bidang = ?', 'email = ?', 'telepon = ?', 'is_active = ?'];
    $values = [
        $namaLengkap,
        $nextRole,
        $nextBidang,
        $email !== '' ? $email : null,
        $telepon !== '' ? $telepon : null,
        $isActive === false ? 0 : 1,
    ];

    if ($password !== '') {
        if (strlen($password) < 10) {
            json_response(['error' => 'Password baru minimal 10 karakter.'], 422);
        }
        $fields[] = 'password_hash = ?';
        $values[] = password_hash($password, PASSWORD_BCRYPT, ['cost' => 12]);
    }

    $values[] = $id;
    $upd = $pdo->prepare('UPDATE users SET ' . implode(', ', $fields) . ' WHERE id = ?');
    $upd->execute($values);
    json_response(['success' => true]);
}

if ($method === 'POST' && preg_match('#^/api/admin/users/(\d+)/reset-password$#', $route, $m)) {
    require_admin($pdo);
    $id = (int)$m[1];
    $stmt = $pdo->prepare('SELECT id, username FROM users WHERE id = ? LIMIT 1');
    $stmt->execute([$id]);
    $found = $stmt->fetch();
    if (!$found) {
        json_response(['error' => 'Pengguna tidak ditemukan.'], 404);
    }
    $defaultPassword = 'Pengaduan26';
    $hash = password_hash($defaultPassword, PASSWORD_BCRYPT, ['cost' => 12]);
    $upd = $pdo->prepare('UPDATE users SET password_hash = ? WHERE id = ?');
    $upd->execute([$hash, $id]);
    json_response(['success' => true, 'username' => (string)$found['username'], 'defaultPassword' => $defaultPassword]);
}

if ($method === 'POST' && $route === '/api/gemini/chat') {
    $user = require_auth($pdo);
    if (!in_array($user['role'], ['admin', 'kepala_sekolah'], true)) {
        json_response(['error' => 'Asisten AI hanya tersedia untuk Kepala Sekolah dan Administrator.'], 403);
    }

    $apiKey = env_value('GEMINI_API_KEY', '');
    if ($apiKey === '') {
        json_response(['error' => 'GEMINI_API_KEY belum dikonfigurasi pada server.'], 503);
    }

    $body = read_json_body();
    $messages = $body['messages'] ?? null;
    if (!is_array($messages) || count($messages) === 0) {
        json_response(['error' => 'Messages array is required.'], 400);
    }

    if (!function_exists('curl_init')) {
        json_response(['error' => 'Ekstensi PHP cURL tidak aktif pada server.'], 500);
    }

    $basePrompt = (string)($body['systemInstruction'] ?? 'Anda adalah Asisten Eksekutif Kepala Sekolah SMK Negeri 6 Jember. Berikan analisis pengaduan, evaluasi urgensi, draf disposisi, dan rekomendasi kebijakan secara formal, santun, terstruktur, dan solutif.');
    $complaintsContext = (string)($body['complaintsContext'] ?? '');
    $systemText = $complaintsContext !== '' ? "{$basePrompt}\n\nDATA PENGADUAN:\n{$complaintsContext}" : $basePrompt;

    $mapped = [];
    foreach ($messages as $msg) {
        $text = trim((string)($msg['text'] ?? ''));
        if ($text === '') {
            continue;
        }
        $role = (($msg['role'] ?? '') === 'model' || ($msg['role'] ?? '') === 'assistant') ? 'model' : 'user';
        $mapped[] = [
            'role' => $role,
            'parts' => [['text' => $text]],
        ];
    }
    $firstUserIdx = null;
    foreach ($mapped as $idx => $entry) {
        if ($entry['role'] === 'user') {
            $firstUserIdx = $idx;
            break;
        }
    }
    $contents = $firstUserIdx !== null ? array_slice($mapped, $firstUserIdx) : $mapped;
    if (count($contents) === 0) {
        json_response(['error' => 'Pesan pengguna tidak boleh kosong.'], 400);
    }

    $requestedModel = trim((string)($body['model'] ?? ''));
    $candidates = array_values(array_unique(array_filter([
        $requestedModel !== '' ? $requestedModel : 'gemini-3.6-flash',
        'gemini-3.6-flash',
        'gemini-3.5-flash',
        'gemini-3.5-flash-lite',
        'gemini-3.7-flash',
        'gemini-3.1-flash-lite',
        'gemini-3-flash-preview',
        'gemini-flash-lite-latest',
    ])));

    foreach ($candidates as $candidate) {
        $url = 'https://generativelanguage.googleapis.com/v1beta/models/' . rawurlencode($candidate) . ':generateContent?key=' . urlencode($apiKey);
        $payload = json_encode([
            'contents' => $contents,
            'systemInstruction' => ['parts' => [['text' => $systemText]]],
        ]);

        $ch = curl_init($url);
        curl_setopt_array($ch, [
            CURLOPT_POST => true,
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_HTTPHEADER => ['Content-Type: application/json'],
            CURLOPT_POSTFIELDS => $payload,
            CURLOPT_TIMEOUT => 30,
        ]);
        $rawResp = curl_exec($ch);
        $httpCode = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
        curl_close($ch);

        if ($rawResp !== false && $httpCode >= 200 && $httpCode < 300) {
            $decoded = json_decode($rawResp, true);
            $text = $decoded['candidates'][0]['content']['parts'][0]['text'] ?? null;
            if (is_string($text) && $text !== '') {
                json_response(['reply' => $text, 'model' => $candidate]);
            }
        }
    }

    json_response(['error' => 'Layanan AI belum dapat diakses. Silakan coba kembali.'], 503);
}

json_response(['error' => 'Endpoint API tidak ditemukan.'], 404);
