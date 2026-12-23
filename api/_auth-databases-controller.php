<?php

declare(strict_types=1);

require_once __DIR__ . '/auth-databases-model.php';

function getKioskAuthDatabases(): never
{
    startKioskSession();
    $_SESSION['csrf'] ??= bin2hex(random_bytes(32));
    setcookie('XSRF-TOKEN', $_SESSION['csrf'], ['path' => '/pf-kiosk-v5/', 'samesite' => 'Lax',
        'secure' => !empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off']);
    session_write_close();
    respond(['data' => kioskAuthDatabases()]);
}
