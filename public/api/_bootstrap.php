<?php
/**
 * _bootstrap.php
 * Utilitas bersama backend PHP untuk deployment Hostinger hPanel (PHP + MySQL).
 */

declare(strict_types=1);

if (basename($_SERVER['SCRIPT_FILENAME'] ?? '') === '_bootstrap.php') {
    http_response_code(403);
    exit('Forbidden');
}

function send_security_headers(): void
{
    header('Content-Type: application/json; charset=UTF-8');
    header('X-Content-Type-Options: nosniff');
    header('Cache-Control: no-store, no-cache, must-revalidate');
}

function load_app_config(): array
{
    static $config = null;
    if ($config !== null) {
        return $config;
    }

    $config = [];
    $envPaths = [
        __DIR__ . '/../../.env',
        __DIR__ . '/../.env',
        __DIR__ . '/.env',
    ];

    foreach ($envPaths as $envPath) {
        if (is_file($envPath) && is_readable($envPath)) {
            $lines = file($envPath, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) ?: [];
            foreach ($lines as $line) {
                $trimmed = trim($line);
                if ($trimmed === '' || str_starts_with($trimmed, '#')) {
                    continue;
                }
                $eqPos = strpos($trimmed, '=');
                if ($eqPos === false) {
                    continue;
                }
                $key = trim(substr($trimmed, 0, $eqPos));
                $val = trim(substr($trimmed, $eqPos + 1));
                $val = trim($val, "\"'");
                if ($key !== '') {
                    $config[$key] = $val;
                }
            }
            break;
        }
    }

    $phpConfigPath = __DIR__ . '/config.php';
    if (is_file($phpConfigPath) && is_readable($phpConfigPath)) {
        $loaded = require $phpConfigPath;
        if (is_array($loaded)) {
            foreach ($loaded as $k => $v) {
                if ($v !== '' && $v !== null) {
                    $config[$k] = (string)$v;
                }
            }
        }
    }

    return $config;
}

function env_value(string $key, string $default = ''): string
{
    $cfg = load_app_config();
    if (isset($cfg[$key]) && $cfg[$key] !== '') {
        return (string)$cfg[$key];
    }
    $val = getenv($key);
    return ($val !== false && $val !== '') ? (string)$val : $default;
}

function get_pdo(): PDO
{
    static $pdo = null;
    if ($pdo !== null) {
        return $pdo;
    }

    $host = env_value('DB_HOST', '127.0.0.1');
    $port = env_value('DB_PORT', '3306');
    $name = env_value('DB_NAME', 'pengaduan_smkn6');
    $user = env_value('DB_USER', 'root');
    $pass = env_value('DB_PASS', '');

    $dsn = "mysql:host={$host};port={$port};dbname={$name};charset=utf8mb4";
    $pdo = new PDO($dsn, $user, $pass, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    ]);
    return $pdo;
}

function json_response(array $payload, int $status = 200): void
{
    http_response_code($status);
    echo json_encode($payload, JSON_UNESCAPED_UNICODE);
    exit;
}

function read_json_body(): array
{
    $raw = file_get_contents('php://input');
    if ($raw === false || trim($raw) === '') {
        return [];
    }
    $decoded = json_decode($raw, true);
    return is_array($decoded) ? $decoded : [];
}

function is_https_request(): bool
{
    if (!empty($_SERVER['HTTPS']) && strtolower((string)$_SERVER['HTTPS']) !== 'off') {
        return true;
    }
    if (!empty($_SERVER['HTTP_X_FORWARDED_PROTO']) && strtolower((string)$_SERVER['HTTP_X_FORWARDED_PROTO']) === 'https') {
        return true;
    }
    return ((int)($_SERVER['SERVER_PORT'] ?? 80)) === 443;
}

function start_app_session(): void
{
    if (session_status() === PHP_SESSION_ACTIVE) {
        return;
    }
    session_name('smkn6_sid');
    session_set_cookie_params([
        'lifetime' => 8 * 3600,
        'path' => '/',
        'domain' => '',
        'secure' => is_https_request(),
        'httponly' => true,
        'samesite' => 'Lax',
    ]);
    session_start();
}

function public_user_payload(array $u): array
{
    return [
        'id' => (int)$u['id'],
        'username' => (string)$u['username'],
        'namaLengkap' => (string)$u['nama_lengkap'],
        'role' => (string)$u['role'],
        'bidang' => (string)$u['bidang'],
    ];
}

function destroy_app_session(): void
{
    $_SESSION = [];
    if (ini_get('session.use_cookies')) {
        $params = session_get_cookie_params();
        setcookie(
            session_name(),
            '',
            time() - 42000,
            $params['path'] ?: '/',
            $params['domain'] ?: '',
            (bool)$params['secure'],
            (bool)$params['httponly']
        );
    }
    if (session_status() === PHP_SESSION_ACTIVE) {
        session_destroy();
    }
}

function resolve_session_user(PDO $pdo): ?array
{
    start_app_session();
    $userId = $_SESSION['user_id'] ?? null;
    if (!$userId) {
        return null;
    }
    $stmt = $pdo->prepare('SELECT id, username, nama_lengkap, role, bidang, is_active FROM users WHERE id = ? LIMIT 1');
    $stmt->execute([(int)$userId]);
    $row = $stmt->fetch();
    if (!$row || !(int)$row['is_active']) {
        destroy_app_session();
        return null;
    }
    $user = public_user_payload($row);
    $_SESSION['user'] = $user;
    return $user;
}

function require_auth(PDO $pdo): array
{
    $user = resolve_session_user($pdo);
    if (!$user) {
        json_response(['error' => 'Silakan login terlebih dahulu.'], 401);
    }
    return $user;
}

function require_admin(PDO $pdo): array
{
    $user = require_auth($pdo);
    if (($user['role'] ?? '') !== 'admin') {
        json_response(['error' => 'Fitur ini hanya dapat diakses Administrator.'], 403);
    }
    return $user;
}

function valid_role(string $role): bool
{
    return in_array($role, ['admin', 'petugas', 'kepala_sekolah'], true);
}

function valid_bidang(string $bidang): bool
{
    return in_array($bidang, ['Semua', 'Sarpras', 'Kesiswaan', 'Kurikulum', 'Humas', 'BK', 'Tata Usaha'], true);
}

function insert_user_account(PDO $pdo, array $input): int
{
    $cleanUsername = strtolower(trim((string)($input['username'] ?? '')));
    $cleanName = trim((string)($input['namaLengkap'] ?? $input['nama_lengkap'] ?? ''));
    $password = (string)($input['password'] ?? '');
    $role = trim((string)($input['role'] ?? ''));
    $bidangDefault = $role === 'petugas' ? '' : 'Semua';
    $bidang = trim((string)($input['bidang'] ?? $bidangDefault));
    $email = trim((string)($input['email'] ?? ''));
    $telepon = trim((string)($input['telepon'] ?? ''));

    if (!preg_match('/^[a-z0-9._-]{3,50}$/', $cleanUsername)) {
        throw new InvalidArgumentException('Username 3–50 karakter: huruf kecil, angka, titik, garis bawah, atau tanda hubung.', 422);
    }
    $nameLen = function_exists('mb_strlen') ? mb_strlen($cleanName) : strlen($cleanName);
    if ($nameLen < 3 || $nameLen > 100) {
        throw new InvalidArgumentException('Nama lengkap wajib diisi (3–100 karakter).', 422);
    }
    if (strlen($password) < 10) {
        throw new InvalidArgumentException('Kata sandi minimal 10 karakter.', 422);
    }
    if (!valid_role($role) || !valid_bidang($bidang)) {
        throw new InvalidArgumentException('Peran atau bidang tidak valid.', 422);
    }
    if ($role === 'petugas' && $bidang === 'Semua') {
        throw new InvalidArgumentException('Akun petugas wajib memiliki satu bidang tugas.', 422);
    }
    if ($role !== 'petugas' && $bidang !== 'Semua') {
        throw new InvalidArgumentException('Admin dan Kepala Sekolah harus memiliki bidang Semua.', 422);
    }

    $hash = password_hash($password, PASSWORD_BCRYPT, ['cost' => 12]);
    $stmt = $pdo->prepare(
        'INSERT INTO users (username, password_hash, nama_lengkap, role, bidang, email, telepon, is_active) VALUES (?, ?, ?, ?, ?, ?, ?, 1)'
    );
    $stmt->execute([
        $cleanUsername,
        $hash,
        $cleanName,
        $role,
        $bidang,
        $email !== '' ? $email : null,
        $telepon !== '' ? $telepon : null,
    ]);

    return (int)$pdo->lastInsertId();
}
