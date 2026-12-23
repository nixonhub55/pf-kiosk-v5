<?php

declare(strict_types=1);

function startKioskSession(): void
{
    if (session_status() !== PHP_SESSION_ACTIVE) {
        session_name('PF_KIOSK_V5');
        session_start([
            'use_strict_mode' => 1,
            'use_only_cookies' => 1,
            'cookie_path' => '/pf-kiosk-v5/',
            'cookie_httponly' => true,
            'cookie_samesite' => 'Lax',
            'cookie_secure' => !empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off',
        ]);
    }

}

function kioskIdentity(): array
{
    startKioskSession();
    $user = $_SESSION['user'] ?? null;
    session_write_close();
    if (!is_array($user) || ($user['authenticated'] ?? false) !== true
        || empty($user['identityId']) || empty($user['username'])
        || !preg_match('/\A[A-Za-z0-9_]{1,64}\z/', (string) ($user['database'] ?? ''))
        || (int) ($user['expiresAt'] ?? 0) <= time()) {
        respond(['success' => false, 'message' => 'Unauthenticated'], 401);
    }

    return $user;
}
