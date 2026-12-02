<?php
/**
 * Salin file ini menjadi `config.php` di folder yang sama (`public_html/api/config.php`)
 * lalu isi kredensial database MySQL dari Hostinger hPanel.
 * File ini diblokir akses HTTP langsung oleh `.htaccess`.
 */
return [
    'DB_HOST' => '127.0.0.1',
    'DB_PORT' => '3306',
    'DB_NAME' => 'u123456789_pengaduan',
    'DB_USER' => 'u123456789_admin',
    'DB_PASS' => 'ISI_PASSWORD_MYSQL_HOSTINGER',
    'GEMINI_API_KEY' => '',
    'VAPID_PUBLIC_KEY' => '',
    'VAPID_PRIVATE_KEY' => '',
];
