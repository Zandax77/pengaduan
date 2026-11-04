<?php
/**
 * api/pengaduan.php
 * Endpoint Pengiriman Laporan Pengaduan & Unggah Foto Bukti
 * Dilengkapi validasi keamanan file di sisi backend PHP
 */

header('Content-Type: application/json; charset=UTF-8');
header('X-Content-Type-Options: nosniff');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['status' => 'error', 'message' => 'Metode tidak diizinkan. Gunakan POST.']);
    exit;
}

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

// 1. Validasi Input Formulir
$judul = trim($_POST['judul'] ?? '');
$kategoriId = filter_input(INPUT_POST, 'kategori_id', FILTER_VALIDATE_INT);
$isiPengaduan = trim($_POST['isi_pengaduan'] ?? '');
$lokasi = trim($_POST['lokasi_kejadian'] ?? '');
$tingkatUrgensi = in_array($_POST['tingkat_urgensi'] ?? '', ['rendah', 'sedang', 'tinggi']) ? $_POST['tingkat_urgensi'] : 'sedang';
$sifatLaporan = in_array($_POST['sifat_laporan'] ?? '', ['publik', 'rahasia', 'anonim']) ? $_POST['sifat_laporan'] : 'rahasia';
$peranPelapor = in_array($_POST['peran_pelapor'] ?? '', ['siswa', 'wali_murid', 'guru_karyawan', 'masyarakat']) ? $_POST['peran_pelapor'] : 'siswa';
$namaPelapor = ($sifatLaporan === 'anonim') ? null : trim($_POST['nama_pelapor'] ?? '');
$kontakPelapor = ($sifatLaporan === 'anonim') ? null : trim($_POST['kontak_pelapor'] ?? '');

if (empty($judul) || empty($isiPengaduan) || !$kategoriId) {
    http_response_code(422);
    echo json_encode([
        'status' => 'error',
        'message' => 'Mohon lengkapi judul, kategori, dan isi pengaduan.'
    ]);
    exit;
}

// 2. Validasi & Penyimpanan Bukti Foto (Mobile Upload Security)
$uploadedFileName = null;
if (!empty($_FILES['bukti_foto']) && $_FILES['bukti_foto']['error'] === UPLOAD_ERR_OK) {
    $fileTmp = $_FILES['bukti_foto']['tmp_name'];
    $fileSize = $_FILES['bukti_foto']['size'];
    
    // Maksimum ukuran: 5MB
    if ($fileSize > 5 * 1024 * 1024) {
        http_response_code(422);
        echo json_encode(['status' => 'error', 'message' => 'Ukuran foto maksimal 5 MB.']);
        exit;
    }

    // Periksa MIME type asli dari binary content, bukan hanya ekstensi
    $finfo = new finfo(FILEINFO_MIME_TYPE);
    $mimeType = $finfo->file($fileTmp);
    $allowedMimes = [
        'image/jpeg' => 'jpg',
        'image/png' => 'png',
        'image/webp' => 'webp',
    ];

    if (!array_key_exists($mimeType, $allowedMimes)) {
        http_response_code(422);
        echo json_encode(['status' => 'error', 'message' => 'Format file tidak valid. Hanya JPG, PNG, atau WEBP yang diizinkan.']);
        exit;
    }

    $extension = $allowedMimes[$mimeType];
    $uploadDir = __DIR__ . '/../assets/uploads/';
    if (!is_dir($uploadDir)) {
        mkdir($uploadDir, 0755, true);
    }

    // Nama file acak untuk mencegah overwrite dan path traversal
    $newFileName = 'bukti_' . date('Ymd_His') . '_' . bin2hex(random_bytes(6)) . '.' . $extension;
    $destination = $uploadDir . $newFileName;

    if (move_uploaded_file($fileTmp, $destination)) {
        $uploadedFileName = '/assets/uploads/' . $newFileName;
    } else {
        http_response_code(500);
        echo json_encode(['status' => 'error', 'message' => 'Gagal menyimpan berkas foto di server.']);
        exit;
    }
}

// 3. Generate Kode Tiket Unik SMKN 6 Jember (e.g. SMKN6-2026-XXXX)
$nomorTiket = 'SMKN6-' . date('Y') . '-' . strtoupper(bin2hex(random_bytes(3)));

// 4. Simpan ke Database
$sql = "INSERT INTO pengaduan 
        (nomor_tiket, judul, kategori_id, isi_pengaduan, lokasi_kejadian, tingkat_urgensi, sifat_laporan, nama_pelapor, kontak_pelapor, peran_pelapor, bukti_foto, status, created_at)
        VALUES 
        (:tiket, :judul, :kategori, :isi, :lokasi, :urgensi, :sifat, :nama, :kontak, :peran, :foto, 'menunggu', NOW())";

$stmt = $pdo->prepare($sql);
$stmt->execute([
    ':tiket' => $nomorTiket,
    ':judul' => $judul,
    ':kategori' => $kategoriId,
    ':isi' => $isiPengaduan,
    ':lokasi' => $lokasi,
    ':urgensi' => $tingkatUrgensi,
    ':sifat' => $sifatLaporan,
    ':nama' => $namaPelapor,
    ':kontak' => $kontakPelapor,
    ':peran' => $peranPelapor,
    ':foto' => $uploadedFileName
]);

$pengaduanId = $pdo->lastInsertId();

// 5. Catat ke Riwayat Status (Audit Trail)
$auditStmt = $pdo->prepare("INSERT INTO riwayat_status (pengaduan_id, status_lama, status_baru, catatan, diubah_oleh) VALUES (?, NULL, 'menunggu', 'Laporan pertama kali dikirim oleh pelapor', 'Sistem')");
$auditStmt->execute([$pengaduanId]);

// 6. Respon Sukses
echo json_encode([
    'status' => 'success',
    'message' => 'Pengaduan Anda telah berhasil dikirim ke sistem.',
    'nomor_tiket' => $nomorTiket,
    'tracking_url' => '/?lacak=' . urlencode($nomorTiket)
]);
