<?php

declare(strict_types=1);

function respond(array $body, int $status = 200): never
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    header('X-Content-Type-Options: nosniff');
    echo json_encode($body, JSON_THROW_ON_ERROR | JSON_INVALID_UTF8_SUBSTITUTE);
    exit;
}

function kioskConfig(string $name, string $default = ''): string
{
    static $settings;
    if ($settings === null) {
        $path = getenv('KIOSK_ENV_FILE') ?: dirname(__DIR__) . '/.env';
        $settings = is_file($path) ? (parse_ini_file($path, false, INI_SCANNER_RAW) ?: []) : [];
    }

    $value = getenv($name);
    return $value !== false ? $value : (string) ($settings[$name] ?? $default);
}

function kioskDatabase(?string $database = null): PDO
{
    $host = kioskConfig('DB_HOST', '127.0.0.1');
    $port = (int) kioskConfig('DB_PORT', '3306');
    $database ??= kioskConfig('DB_DATABASE');
    $username = kioskConfig('DB_USERNAME');
    if ($database === '' || $username === '') {
        throw new RuntimeException('Kiosk database connection is not configured.');
    }

    return new PDO("mysql:host=$host;port=$port;dbname=$database;charset=utf8mb4", $username,
        kioskConfig('DB_PASSWORD'), [PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC]);
}
