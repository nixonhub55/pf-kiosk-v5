<?php

declare(strict_types=1);

require __DIR__ . '/bootstrap.php';
require __DIR__ . '/session.php';
require __DIR__ . '/model.php';
require __DIR__ . '/controller.php';
require __DIR__ . '/notifications.php';

$path = trim((string) parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH), '/');
$apiSegment = strrpos('/' . $path, '/api/');
$route = $apiSegment === false ? '' : substr('/' . $path, $apiSegment + 5);

dispatchKioskEndpoint($route, $_SERVER['REQUEST_METHOD'] ?? '');
