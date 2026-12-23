<?php

declare(strict_types=1);

function dispatchKioskMailTest(string $method): never
{
    if (strtolower(kioskConfig('APP_ENV', 'production')) !== 'local') {
        respond(['message' => 'Mail test is only available in local mode.'], 404);
    }
    if ($method !== 'POST') {
        respond(['message' => 'Method not allowed.'], 405);
    }
    try {
        $database = kioskConfig('KIOSK_MAIL_TEST_DATABASE', kioskConfig('DB_DATABASE'));
        $sent = kioskNotify(kioskDatabase($database), ['database' => $database], 'Mail Test',
            ['nixonisomail@gmail.com'], 'P F Mail', 'Payfactor mailer working successfully', 'nixonisomail@gmail.com');
        respond(['message' => $sent ? 'The mail server accepted the test message.'
            : 'Could not send the test email. Check company mail settings and the PHP error log.'], $sent ? 200 : 503);
    } catch (Throwable $error) {
        error_log('Kiosk mail test database setup failed (' . get_class($error) . ': ' . $error->getMessage() . ').');
        respond(['message' => 'Could not connect to the configured company database.'], 503);
    }
}

function dispatchKioskEndpoint(string $route, string $method): never
{
    if ($route === 'mail-test') {
        dispatchKioskMailTest($method);
    }
    $authActions = ['auth/login', 'auth/face-login', 'auth/logout', 'verifyMFA', 'send_mfa', 'goto_Dashboard', 'new_pass', 'auth/captcha'];
    $dashboardActions = ['dashboard/cards', 'dashboard/announcements', 'dashboard/announcements/details',
        'dashboard/schedule-events', 'dashboard/schedule-events/details', 'dashboard/monitoring', 'dashboard/widgets/visibility'];
    $widgets = array_map(static fn (string $widget): string => 'dashboard/widgets/' . $widget, array_keys(KIOSK_DASHBOARD_WIDGETS));
    $getActions = ['auth/databases', 'get-auth.php', 'reports/payslip-record', 'reports/13th-month-pay',
        ...$dashboardActions, ...$widgets];
    $methods = match (true) {
        in_array($route, $authActions, true) => ['POST'],
        in_array($route, ['dashboard/widgets/visibility', 'dashboard/announcements'], true) => ['GET', 'POST'],
        in_array($route, $getActions, true) => ['GET'],
        default => endpointDefinition($route),
    };

    if ($methods === []) {
        respond(['message' => 'Endpoint not found.'], 404);
    }
    if (!in_array($method, $methods, true)) {
        header('Allow: ' . implode(', ', $methods));
        respond(['message' => 'Method not allowed.'], 405);
    }

    if (in_array($route, $authActions, true)) {
        dispatchKioskAuthAction($route);
    }
    if ($route === 'for-approval/appraisals' || $route === 'applications/appraisal/details') {
        dispatchKioskAppraisal($method, $route === 'for-approval/appraisals');
    }
    if ($route === 'applications/hrd-certificate/attachment') {
        dispatchKioskHrdAttachment();
    }
    if ($route === 'for-approval/hr-clearance') {
        dispatchKioskHrClearance();
    }
    if ($route === 'resources/rbp') {
        dispatchKioskRbpLaunch();
    }
    if ($route === 'for-approval/hris') {
        dispatchKioskHris($method);
    }
    if (str_starts_with($route, 'for-approval/')) {
        dispatchKioskApproval($route, $method);
    }
    if (str_starts_with($route, 'applications/')) {
        dispatchKioskApplication($route, $method);
    }
    if (str_starts_with($route, 'auth/forgot-password/')) {
        dispatchKioskPasswordRecovery($route);
    }
    if (str_starts_with($route, 'profile/')) {
        dispatchKioskProfile($route, $method);
    }
    if ($route === 'dashboard/announcements/recipients' || ($route === 'dashboard/announcements' && $method === 'POST')) {
        dispatchKioskAnnouncementComposer($method);
    }
    if ($route === 'dashboard/widgets/visibility' && ($method === 'POST' || isset($_GET['preferences']))) {
        dispatchKioskDashboardPreferences($method);
    }
    if ($route === 'dashboard/widgets/biometrics-data/dtr') {
        dispatchKioskOnlineDtr();
    }
    if (in_array($route, $getActions, true)) {
        dispatchKioskGetAction($route);
    }
    if (str_starts_with($route, 'reports/')) {
        dispatchKioskReports($route, $method);
    }

    respond(['message' => 'This endpoint is registered, but its native PHP handler has not been implemented.'], 501);
}

function dispatchKioskAuthAction(string $route): never
{
    if ($route === 'auth/logout') {
        logoutKioskSession();
    }

    startKioskSession();
    if (empty($_SESSION['csrf']) || !hash_equals($_SESSION['csrf'], $_SERVER['HTTP_X_XSRF_TOKEN'] ?? '')) {
        respond(['message' => 'Reload the sign-in form.'], 403);
    }

    try {
        match ($route) {
            'auth/login' => nativeLogin(),
            'auth/face-login' => nativeFaceLogin(),
            'new_pass' => nativeSetInitialPassword(),
            'auth/captcha' => dispatchKioskCaptcha(),
            'verifyMFA' => verifyNativeMfa(),
            'send_mfa' => sendNativeMfa(),
            'goto_Dashboard' => completeNativeMfa(),
        };
    } catch (Throwable $error) {
        error_log('Native kiosk sign-in failed: ' . $error->getCode());
        respond(['success' => false, 'message' => 'Sign-in is temporarily unavailable.'], 503);
    }
}

function logoutKioskSession(): never
{
    startKioskSession();
    $csrf = $_SESSION['csrf'] ?? '';
    if (($csrf !== '' || isset($_SESSION['user']) || isset($_SESSION['pendingMfa']))
        && ($csrf === '' || !hash_equals($csrf, $_SERVER['HTTP_X_XSRF_TOKEN'] ?? ''))) {
        respond(['message' => 'Your session token expired. Please try again.'], 403);
    }
    $options = session_get_cookie_params();
    if (!session_destroy()) {
        respond(['message' => 'Unable to sign out. Please try again.'], 503);
    }
    $_SESSION = [];
    $expired = ['expires' => time() - 3600, 'path' => $options['path'],
        'secure' => $options['secure'], 'samesite' => $options['samesite'] ?: 'Lax'];
    setcookie(session_name(), '', $expired + ['httponly' => true]);
    setcookie('XSRF-TOKEN', '', $expired);
    respond(['success' => true]);
}

function dispatchKioskGetAction(string $route): never
{
    try {
        if ($route === 'auth/databases') {
            getKioskAuthDatabases();
        }

        $user = kioskIdentity();
        $db = kioskDatabase((string) $user['database']);
        $account = kioskActiveAccount($db, $user);
        if (!$account || $account['pStatus'] === 'T' || (bool) $account['lockedOut']) {
            respond(['success' => false, 'message' => 'Unauthenticated'], 401);
        }
        if (str_starts_with($route, 'dashboard/')) {
            respond(kioskDashboardResponse($db, $route, $user));
        }
        if ($route === 'get-auth.php') {
            respond(['success' => true, 'isloggedIn' => true, 'username' => $account['username'],
                'database' => $user['database'], 'lockedOut' => false, 'menus' => kioskMenus($db, $user)]);
        }

        $from = $_GET['df'] ?? '';
        $to = $_GET['dt'] ?? '';
        if (!is_string($from) || !is_string($to) || strlen($from) > 30 || strlen($to) > 30) {
            respond(['message' => 'Invalid date range.'], 422);
        }

        respond(kioskPayrollReport($db, $route, $user['identityId'], $from, $to));
    } catch (Throwable $error) {
        error_log('Kiosk API request failed: ' . $error->getCode());
        respond(['message' => $route === 'auth/databases' ? 'The database list is unavailable.' : 'The requested data is unavailable.'], 503);
    }
}

function endpointDefinition(string $route): array
{
    if (!preg_match('~\A[a-zA-Z0-9_.-]+(?:/[a-zA-Z0-9_.%+=-]+)*\z~', $route)
        || preg_match('~(?:^|/)\.{1,2}(?:/|$)~', $route)) {
        return [];
    }

    $exact = __DIR__ . '/' . $route . '/endpoint.php';
    if (is_file($exact)) {
        return require $exact;
    }
    $leaf = strrpos($route, '/');
    if ($leaf === false) {
        return [];
    }
    $parameterized = __DIR__ . '/' . substr($route, 0, $leaf) . '/{id}/endpoint.php';
    return is_file($parameterized) ? require $parameterized : [];
}

function getKioskAuthDatabases(): never
{
    startKioskSession();
    $_SESSION['csrf'] ??= bin2hex(random_bytes(32));
    setcookie('XSRF-TOKEN', $_SESSION['csrf'], ['path' => '/pf-kiosk-v5/', 'samesite' => 'Lax',
        'secure' => !empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off']);
    session_write_close();
    respond(['data' => kioskAuthDatabases()]);
}

function nativeLogin(): never
{
    $input = json_decode(file_get_contents('php://input'), true);
    $username = $input['username'] ?? null;
    $password = $input['password'] ?? null;
    $database = $input['database'] ?? null;
    if (!is_string($username) || trim($username) === '' || strlen($username) > 100 ||
        !is_string($password) || $password === '' || strlen($password) > 1024 ||
        !is_string($database) || !preg_match('/\A[A-Za-z0-9_]{1,64}\z/', $database)) {
        respond(['success' => false, 'message' => 'Enter a username, password, and database.'], 422);
    }
    $captcha = $_SESSION['loginCaptcha'] ?? [];
    $_SESSION = array_intersect_key($_SESSION, array_flip(['csrf', 'captchaIssued']));
    session_regenerate_id(true);

    if (!kioskLoginDatabaseAllowed($database)) {
        respond(['success' => false, 'message' => 'Invalid username or password.'], 401);
    }

    $db = kioskDatabase($database);
    $settings = kioskLoginSettings($db);
    if (!$settings || !array_key_exists('enableCaptcha', $settings)) {
        throw new RuntimeException('Sign-in policy unavailable.');
    }
    if ((int) $settings['enableCaptcha'] !== 0) {
        $answer = $input['captcha'] ?? null;
        if (!is_string($answer) || !preg_match('/\A[A-Z0-9]{6}\z/i', trim($answer))
            || ($captcha['database'] ?? null) !== $database || ($captcha['until'] ?? 0) <= time()
            || !password_verify(strtoupper(trim($answer)), $captcha['hash'])) {
            respond(['success' => false, 'message' => 'Enter the verification code from the image.'], 422);
        }
    }
    $account = kioskLoginAccount($db, $username);
    if (!$account || $account['usertype'] !== 'user' || $account['pStatus'] === 'T') {
        respond(['success' => false, 'message' => 'Invalid username or password.'], 401);
    }

    $username = (string) $account['username'];
    $ip = $_SERVER['REMOTE_ADDR'] ?? '';
    $lock = $db->prepare('SELECT GET_LOCK(?, 5)');
    $lock->execute([hash('sha256', 'kiosk-login:' . $database . ':' . $username)]);
    if ((int) $lock->fetchColumn() !== 1) {
        respond(['success' => false, 'message' => 'Another sign-in is in progress. Try again.'], 429);
    }
    $attempt = kioskLoginFailureCount($db, $database, $username, $settings, $ip);
    $limit = max(1, (int) ($settings['logAttempts'] ?: 6));
    if ((int) $account['access_locked'] !== 0) {
        respond(['success' => false, 'message' => 'Your account is locked. Contact your administrator.'], 429);
    }
    if ($attempt >= $limit) {
        $message = ($settings['lockedOutRecoveryType'] ?? '') === 'auto'
            ? 'Too many sign-in attempts. Try again after the company lockout period.'
            : 'Your account is locked. Contact your administrator.';
        respond(['success' => false, 'message' => $message], 429);
    }
    $encrypted = kioskEncrypt($password, $username);
    if ($encrypted === false || !hash_equals((string) $account['password'], base64_encode($encrypted))) {
        authProcedure($db, 'sp_portal_get_failed_login', [1, $username, '', $database, $attempt + 1, $ip, 0]);
        respond(['success' => false, 'message' => 'Invalid username or password.'], 401);
    }
    $initial = $account['pStatus'] === 'D' && kioskRequiresInitialPasswordChange($db);
    if ($initial || kioskPasswordExpired($db, $username, (string) $account['password'])) {
        $_SESSION['pendingPassword'] = ['username' => $username, 'database' => $database,
            'credential' => hash('sha256', (string) $account['password']), 'until' => time() + 600];
        respond(['success' => true, 'requires_password_change' => true,
            'passwordStatus' => $initial ? 'new' : 'expired', 'username' => $username, 'database' => $database]);
    }
    $employee = kioskEmployeeIdentity($db, $account['identityid']);
    $mfa = authProcedure($db, 'sp_portal_mfa_activation', [0, $username])[0]['IsActive'] ?? null;
    if (!$employee || !in_array((string) $mfa, ['0', '1'], true)) {
        throw new RuntimeException('Login policy or identity unavailable.');
    }

    $user = ['username' => $username, 'database' => $database, 'identityId' => (string) $employee['identityId'],
        'name' => trim($employee['firstName'] . ' ' . $employee['lastName']), 'email' => (string) $employee['emailAddress']];
    if ((string) $mfa === '1') {
        $_SESSION['pendingMfa'] = ['user' => $user, 'deadline' => time() + 900, 'attempts' => 0];
        sendNativeMfa();
    }
    finishNativeLogin($user);
}

function kioskFaceTemplateMatch(PDO $db, array $descriptor): ?string
{
    $statement = $db->query("SELECT username, faceDetails FROM users
        WHERE usertype = 'user' AND COALESCE(pStatus, '') <> 'T'
            AND faceDetails IS NOT NULL AND faceDetails <> ''");
    $matches = [];
    foreach ($statement->fetchAll() as $row) {
        $username = (string) ($row['username'] ?? '');
        $saved = $row['faceDetails'] ?? null;
        if (is_string($saved)) {
            $saved = json_decode($saved, true);
        }
        if (!is_array($saved)) {
            continue;
        }
        $entries = array_is_list($saved) ? $saved : [$saved];
        foreach ($entries as $entry) {
            if (!is_array($entry)) {
                continue;
            }
            if (isset($entry['label']) && strcasecmp((string) $entry['label'], $username) !== 0) {
                continue;
            }
            $vectors = $entry['descriptors'] ?? null;
            if ($vectors === null && array_is_list($entry) && count($entry) === 128
                && !is_array($entry[0] ?? null)) {
                $vectors = [$entry];
            }
            if (!is_array($vectors)) {
                continue;
            }
            foreach ($vectors as $template) {
                if (!is_array($template) || count($template) !== 128) {
                    continue;
                }
                $distanceSquared = 0.0;
                foreach ($descriptor as $index => $value) {
                    $difference = (float) $value - (float) ($template[$index] ?? NAN);
                    $distanceSquared += $difference * $difference;
                }
                if (sqrt($distanceSquared) < 0.6) {
                    $matches[$username] = true;
                    break 2;
                }
            }
        }
    }
    return count($matches) === 1 ? (string) array_key_first($matches) : null;
}

function nativeFaceLogin(): never
{
    $input = json_decode(file_get_contents('php://input'), true);
    $database = $input['database'] ?? null;
    $descriptor = $input['descriptor'] ?? null;
    if (!is_string($database) || !preg_match('/\A[A-Za-z0-9_]{1,64}\z/', $database)
        || !is_array($descriptor) || !array_is_list($descriptor) || count($descriptor) !== 128) {
        respond(['success' => false, 'message' => 'Select a database and provide a valid face capture.'], 422);
    }
    foreach ($descriptor as $value) {
        if ((!is_float($value) && !is_int($value)) || !is_finite((float) $value) || abs((float) $value) > 10) {
            respond(['success' => false, 'message' => 'The face capture is invalid. Try again.'], 422);
        }
    }

    $captcha = $_SESSION['loginCaptcha'] ?? [];
    $_SESSION = array_intersect_key($_SESSION, array_flip(['csrf', 'captchaIssued']));
    session_regenerate_id(true);
    if (!kioskLoginDatabaseAllowed($database)) {
        respond(['success' => false, 'message' => 'Face sign-in failed. Check your username and database.'], 401);
    }
    $db = kioskDatabase($database);
    $settings = kioskLoginSettings($db);
    if (!$settings || !array_key_exists('enableCaptcha', $settings)) {
        throw new RuntimeException('Sign-in policy unavailable.');
    }
    if ((int) $settings['enableCaptcha'] !== 0) {
        $answer = $input['captcha'] ?? null;
        if (!is_string($answer) || !preg_match('/\A[A-Z0-9]{6}\z/i', trim($answer))
            || ($captcha['database'] ?? null) !== $database || ($captcha['until'] ?? 0) <= time()
            || !password_verify(strtoupper(trim($answer)), $captcha['hash'])) {
            respond(['success' => false, 'message' => 'Enter the verification code from the image.'], 422);
        }
    }
    $username = kioskFaceTemplateMatch($db, $descriptor);
    if ($username === null) {
        respond(['success' => false, 'message' => 'No unique registered face matched. Try again or sign in with your password.'], 401);
    }
    $account = kioskLoginAccount($db, $username);
    if (!$account || $account['usertype'] !== 'user' || $account['pStatus'] === 'T') {
        respond(['success' => false, 'message' => 'Face sign-in failed. Check your username and database.'], 401);
    }
    $username = (string) $account['username'];
    $ip = $_SERVER['REMOTE_ADDR'] ?? '';
    $lock = $db->prepare('SELECT GET_LOCK(?, 5)');
    $lock->execute([hash('sha256', 'kiosk-login:' . $database . ':' . $username)]);
    if ((int) $lock->fetchColumn() !== 1) {
        respond(['success' => false, 'message' => 'Another sign-in is in progress. Try again.'], 429);
    }
    $attempt = kioskLoginFailureCount($db, $database, $username, $settings, $ip);
    $limit = max(1, (int) ($settings['logAttempts'] ?: 6));
    if ((int) $account['access_locked'] !== 0 || $attempt >= $limit) {
        respond(['success' => false, 'message' => 'Your account is locked or temporarily unavailable.'], 429);
    }
    $initial = $account['pStatus'] === 'D' && kioskRequiresInitialPasswordChange($db);
    if ($initial || kioskPasswordExpired($db, $username, (string) $account['password'])) {
        respond(['success' => false, 'message' => 'Sign in with your password to complete the required password change.'], 403);
    }
    $employee = kioskEmployeeIdentity($db, $account['identityid']);
    $mfa = authProcedure($db, 'sp_portal_mfa_activation', [0, $username])[0]['IsActive'] ?? null;
    if (!$employee || !in_array((string) $mfa, ['0', '1'], true)) {
        throw new RuntimeException('Login policy or identity unavailable.');
    }
    $user = ['username' => $username, 'database' => $database, 'identityId' => (string) $employee['identityId'],
        'name' => trim($employee['firstName'] . ' ' . $employee['lastName']), 'email' => (string) $employee['emailAddress']];
    if ((string) $mfa === '1') {
        $_SESSION['pendingMfa'] = ['user' => $user, 'deadline' => time() + 900, 'attempts' => 0];
        sendNativeMfa();
    }
    finishNativeLogin($user);
}

function sendNativeMfa(): never
{
    $pending = $_SESSION['pendingMfa'] ?? [];
    if (time() >= ($pending['deadline'] ?? 0) || !empty($pending['verified']) || ($pending['attempts'] ?? 0) >= 5) {
        respond(['success' => false, 'message' => 'Start a new sign-in.'], 401);
    }
    if (time() < ($pending['sentAt'] ?? 0) + 60) {
        respond(['success' => false, 'message' => 'Wait one minute before requesting another code.'], 429);
    }
    $user = $pending['user'];
    $sender = kioskConfig('KIOSK_MFA_FROM');
    if (!filter_var($sender, FILTER_VALIDATE_EMAIL) || !filter_var($user['email'], FILTER_VALIDATE_EMAIL)) {
        respond(['success' => false, 'message' => 'MFA email is unavailable. Contact your administrator.'], 503);
    }
    $otp = str_pad((string) random_int(0, 999999), 6, '0', STR_PAD_LEFT);
    $reference = strtoupper(bin2hex(random_bytes(4)));
    if (!mail($user['email'], 'Payfactor sign-in code', "Code: $otp\nReference: $reference\nExpires in five minutes.", ['From' => $sender])) {
        respond(['success' => false, 'message' => 'MFA email could not be sent.'], 503);
    }
    $_SESSION['pendingMfa']['hash'] = password_hash($otp, PASSWORD_DEFAULT);
    $_SESSION['pendingMfa']['sentAt'] = time();
    respond(['success' => true, 'requires_mfa' => true, 'username' => $user['username'], 'database' => $user['database'],
        'emailAddress' => $user['email'], 'refno' => $reference]);
}

function verifyNativeMfa(): never
{
    $input = json_decode(file_get_contents('php://input'), true);
    $otp = $input['otp'] ?? null;
    $pending = $_SESSION['pendingMfa'] ?? [];
    if (!isset($pending['hash']) || !empty($pending['verified']) ||
        time() >= min($pending['deadline'], $pending['sentAt'] + 300) || $pending['attempts'] >= 5) {
        respond(['otpResult' => ['num' => 1, 'msg' => 'The code expired. Sign in again.']], 401);
    }
    ++$_SESSION['pendingMfa']['attempts'];
    if (!is_string($otp) || !preg_match('/\A\d{6}\z/', $otp) || !password_verify($otp, $pending['hash'])) {
        respond(['otpResult' => ['num' => 1, 'msg' => 'Incorrect code.']]);
    }
    unset($_SESSION['pendingMfa']['hash']);
    $_SESSION['pendingMfa']['verified'] = true;
    respond(['otpResult' => ['num' => 0, 'msg' => 'Verified.']]);
}

function finishNativeLogin(array $user): never
{
    $db = kioskDatabase($user['database']);
    $menus = kioskMenus($db, $user);
    $account = kioskActiveAccount($db, $user);
    if (!$account || $account['pStatus'] === 'T' || (int) $account['lockedOut'] !== 0) {
        respond(['success' => false, 'message' => 'Your account is unavailable.'], 401);
    }
    $recent = $db->prepare('DELETE FROM `pf-common`.`user_failed_logins` WHERE username = ? AND `database` = ?');
    $recent->execute([$user['username'], $user['database']]);
    $reset = $db->prepare('UPDATE users SET attempts = 0, lastAttempt = NULL
        WHERE username = ? AND identityid = ? AND COALESCE(access_locked, 0) = 0');
    $reset->execute([$user['username'], $user['identityId']]);
    session_regenerate_id(true);
    $_SESSION = ['csrf' => $_SESSION['csrf'], 'user' => $user + ['authenticated' => true, 'expiresAt' => time() + 14400]];
    respond(['success' => true, 'isloggedIn' => true, 'menus' => $menus, 'username' => $user['username'], 'database' => $user['database'],
        'userId' => $user['identityId'], 'name' => $user['name'], 'userEmail' => $user['email']]);
}

function completeNativeMfa(): never
{
    $pending = $_SESSION['pendingMfa'] ?? [];
    if (($pending['verified'] ?? false) !== true || time() >= ($pending['deadline'] ?? 0)) {
        respond(['success' => false, 'message' => 'Verify your sign-in code first.'], 401);
    }
    finishNativeLogin($pending['user']);
}

const KIOSK_DASHBOARD_WIDGETS = [
    'loan-overview' => ['loanOverview', 'loanOverView'],
    'dtr-view' => ['dtrView', 'dtrViewPerCutOff'],
    'biometrics-data' => ['biometricsData', 'others', 'BiometricsData'],
    'leave-balances' => ['leaveBalances', 'others', 'LeaveBalances'],
    'employee-biometrics-logs' => ['employeeBiometricsLogs', 'EmployeeBiometricsLogs'],
    'employee-schedule' => ['employeeSchedule', 'EmployeeSchedule'],
    'year-to-date' => ['yearToDate', 'YearToDate'],
];

function kioskEncrypt(string $value, string $identity): string|false
{
    return openssl_encrypt($value, 'AES-256-CBC', hash('sha256', $identity), 0,
        substr(hash('sha256', 'p@yf@ct0rt34m2018'), 0, 16));
}

function dashboardQuery(string $key): string
{
    $value = $_GET[$key] ?? '';
    if (!is_string($value) || strlen($value) > 1024) {
        respond(['message' => 'Invalid dashboard filter.'], 422);
    }
    return $value;
}

function kioskDashboardResponse(PDO $db, string $route, array $user): array
{
    $identityId = (string) $user['identityId'];
    $approver = kioskApprover($db, $user['username']);
    $settings = kioskDashboardSettings($db, $identityId);

    switch ($route) {
        case 'dashboard/cards':
            return kioskDashboardCards($db, $user, $approver, $settings);
        case 'dashboard/monitoring':
            return kioskDashboardMonitoring($db, $identityId, $approver, $settings);
        case 'dashboard/announcements':
            $visible = kioskDashboardEnabled($settings, $approver, 'annonucement');
            $rows = $visible ? dashboardProcedure($db, 'sp_portal_announcement', [1, 0, 0, 0, 0, 0, $identityId]) : [];
            return ['visible' => $visible, 'announcements' => array_map(static fn (array $row): array => [
                'id' => (int) $row['id'], 'subject' => $row['pSubject'], 'fullname' => $row['fullname'],
                'timeAgo' => $row['time_ago'], 'datePosted' => $row['datePosted'],
            ], $rows)];
        case 'dashboard/announcements/details':
            $id = filter_var(dashboardQuery('id'), FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
            if ($id === false) {
                respond(['message' => 'Invalid announcement.'], 422);
            }
            $visible = kioskDashboardEnabled($settings, $approver, 'annonucement');
            $unviewed = $visible ? dashboardProcedure($db, 'sp_portal_announcement', [1, 0, 0, 0, 0, 0, $identityId]) : [];
            if (!in_array($id, array_map('intval', array_column($unviewed, 'id')), true)) {
                return ['details' => null];
            }
            $row = dashboardProcedure($db, 'sp_portal_announcement', [1, $id, '', '', '', '', $identityId])[0] ?? null;
            return ['details' => $row === null ? null : ['id' => (int) $row['id'], 'subject' => $row['pSubject'],
                'content' => $row['content'], 'datePosted' => $row['datePosted']]];
        case 'dashboard/schedule-events':
            $visible = kioskDashboardEnabled($settings, $approver, 'calendar');
            $rows = $visible ? kioskDashboardCalendar($db, $identityId) : [];
            return ['visible' => $visible, 'events' => array_map(static fn (array $row): array => [
                'appNo' => $row['appNo'], 'encId' => base64_encode((string) kioskEncrypt((string) $row['appNo'], $identityId)),
                'switch' => (int) $row['switch'], 'appDoc' => $row['appDoc'], 'appStatus' => $row['appStatus'],
                'date' => $row['appDateFrom'], 'color' => $row['appColor'], 'title' => trim($row['appDoc'] . ' ' . $row['appStatus']),
            ], $rows)];
        case 'dashboard/schedule-events/details':
            $switch = filter_var(dashboardQuery('switch'), FILTER_VALIDATE_INT, ['options' => ['min_range' => 0, 'max_range' => 5]]);
            $encId = dashboardQuery('encId');
            if ($switch === false || $encId === '') {
                respond(['message' => 'Invalid schedule event.'], 422);
            }
            if (kioskDashboardEnabled($settings, $approver, 'calendar')) {
                foreach (kioskDashboardCalendar($db, $identityId) as $event) {
                    $token = base64_encode((string) kioskEncrypt((string) $event['appNo'], $identityId));
                    if ((int) $event['switch'] === $switch && hash_equals($token, $encId)) {
                        $number = (string) $event['appNo'];
                        return [
                            'details' => kioskApplicationInfo($db, [1, $switch, $number, $identityId, 'F', '1991-01-01', ''])[0] ?? null,
                            'wizard' => kioskProcedureResult($db, 'sp_get_approval', [0, $switch, $number]),
                        ];
                    }
                }
            }
            return ['details' => null];
        case 'dashboard/widgets/visibility':
            $visible = [];
            foreach (KIOSK_DASHBOARD_WIDGETS as $config) {
                [$key, $name, $title] = $config + [2 => null];
                $visible[$key] = kioskDashboardEnabled($settings, $approver, $name, $title, $title !== null);
            }
            return ['visible' => $visible];
    }

    $widget = substr($route, strlen('dashboard/widgets/'));
    [, $name, $title] = KIOSK_DASHBOARD_WIDGETS[$widget] + [2 => null];
    if (!kioskDashboardEnabled($settings, $approver, $name, $title, $title !== null)) {
        return ['visible' => false];
    }

    $data = match ($widget) {
        'dtr-view' => kioskDashboardDtr($db, $identityId, dashboardQuery('payrollPeriodId')),
        'biometrics-data' => kioskDashboardBiometrics($db, $identityId),
        'year-to-date' => kioskDashboardYearToDate($db, $identityId, dashboardQuery('year')),
        'loan-overview' => ['rows' => dashboardProcedure($db, 'sp_loan_overview',
            [0, $identityId, dashboardQuery('dateFrom'), dashboardQuery('dateTo')])],
        'leave-balances' => ['rows' => dashboardProcedure($db, 'sp_portal_get_leave_balance', [0, $identityId])],
        'employee-biometrics-logs' => ['rows' => dashboardProcedure($db, 'sp_employee_bio_logs',
            [0, $identityId, dashboardQuery('dateFrom'), dashboardQuery('dateTo')])],
        'employee-schedule' => ['rows' => dashboardQuery('dateTo') === '' ? [] : dashboardProcedure($db, 'sp_get_employee_schedules',
            [0, $identityId, dashboardQuery('dateFrom'), dashboardQuery('dateTo')])],
    };
    return ['visible' => true] + $data;
}

function dispatchKioskApplication(string $route, string $method): never
{
    $parts = explode('/', $route);
    $type = $parts[1] ?? '';
    $action = $parts[2] ?? '';
    try {
        $user = kioskIdentity();
        $identityId = (string) $user['identityId'];
        $db = kioskDatabase((string) $user['database']);
        $account = kioskActiveAccount($db, $user);
        if (!$account || $account['pStatus'] === 'T' || (bool) $account['lockedOut']) {
            respond(['message' => 'Unauthenticated'], 401);
        }
        if ($method !== 'GET' && (empty($_SESSION['csrf'])
            || !hash_equals($_SESSION['csrf'], $_SERVER['HTTP_X_XSRF_TOKEN'] ?? ''))) {
            respond(['message' => 'Your session token expired. Please try again.'], 419);
        }
        if ($type === 'authority-to-deduct') {
            respond(kioskDeductionRequest($db, $identityId, $action));
        }
        if ($type === 'clearance') {
            dispatchKioskEmployeeClearance($method, $db, $identityId);
        }
        if ($type === 'appraisal') {
            dispatchKioskAppraisalList($db, $identityId);
        }

        [$permission, $mode, $field, $title] = KIOSK_APPLICATION_TYPES[$type];
        if (!kioskCanApply($db, $identityId, $permission)) {
            respond(['message' => 'You do not have access to this application.'], 403);
        }
        if ($method === 'POST') {
            if ($type === 'leave' && $action === 'cancel-approved') {
                kioskCancelApprovedLeave($db, $user, kioskApplicationBody());
            }
            respond(submitKioskApplication($db, $type, $mode, $field, $title, $user));
        }
        if ($method === 'DELETE') {
            $id = kioskOwnApplication($db, $mode, $field, $identityId, rawurldecode($action), false);
            if ($id === '') {
                respond(['message' => 'Pending application not found.'], 404);
            }
            $started = microtime(true);
            $result = match ($type) {
                'time-entry' => kioskProcedureResult($db, 'sp_timeentry_delete_request', [0, $id]),
                'overtime' => kioskProcedureResult($db, 'sp_overtime_delete', [0, $id]),
                'time-adjustment' => kioskProcedureResult($db, 'sp_time_adj_cancel_request', [0, $id]),
                'official-business' => kioskProcedureResult($db, 'sp_ob_application_cancel', [0, $id]),
                default => kioskProcedureResult($db, 'sp_delete_application_form', [0, $mode, $id]),
            };
            kioskApplicationAudit($db, $user['username'], $title . ' -> Cancel Request',
                (int) $result['num'] === 0 ? 'Success' : 'Failed', (string) $result['msg'], $started);
            respond($result);
        }

        switch ($action) {
            case '':
                $result = [
                    'pending_list' => kioskApplicationList($db, $mode, $field, $identityId, 'P'),
                    'history' => kioskApplicationList($db, $mode, $field, $identityId, 'H'),
                    'status' => kioskProcedureResult($db, 'sp_dropdown_fill', [4, 0]),
                ];
                if ($type === 'leave') {
                    $result['sched_list'] = kioskProcedureResult($db, 'sp_dropdown_fill', [1, 0]);
                    $result['holidays'] = kioskProcedureResult($db, 'sp_get_holidaysholiday', [0]);
                }
                respond($result);
            case 'history':
                respond(kioskApplicationList($db, $mode, $field, $identityId, dashboardQuery('status'),
                    dashboardQuery('df'), dashboardQuery('dt')));
            case 'status-options':
                respond(kioskProcedureResult($db, 'sp_dropdown_fill', [4, 0]));
            case 'form':
                if ($type === 'schedule-change' && array_key_exists('schedule_date', $_GET)) {
                    $query = kioskApplicationInput($_GET, ['schedule_date' => 'required|date_format:Y-m-d']);
                    $date = $query['schedule_date'];
                    $day = kioskAssignedScheduleDay($db, $identityId, $date);
                    if ($day === null) {
                        respond(['message' => 'Schedule change is unavailable for this date.'], 422);
                    }
                    respond(kioskCalendarScheduleChangeForm($db, $identityId, $date, $day));
                }

                $token = dashboardQuery('app_id');
                $id = $token === '' || $token === '0' ? 0 : (
                    kioskApprovalDetailNumber($db, $mode, $identityId, $token, false)
                    ?? kioskOwnApplication($db, $mode, $field, $identityId, $token, true)
                );
                if ($id === '') {
                    respond(['message' => 'Application not found.'], 404);
                }
                $form = kioskApplicationForm(kioskDatabase((string) $user['database']), $type, $mode, $identityId, $id);
                if ($type === 'leave' && $token !== '' && $token !== '0') {
                    $approved = kioskApprovedLeave($db, $identityId, $token);
                    $form['can_cancel_approved'] = $approved !== null && kioskLeaveCancellationAllowed($approved);
                }
                if ($type === 'hrd-certificate' && $id !== 0) {
                    $directory = kioskHrdStorage();
                    $record = $db->prepare("SELECT 1 FROM hrdcertificate WHERE appNo = ? AND identityID = ? AND status = 'A'");
                    $record->execute([$id, $identityId]);
                    $form['hasCertificatePdf'] = $directory !== null && (bool) $record->fetchColumn()
                        && is_file(kioskHrdAttachment($directory, $user['database'], (string) $id));
                }
                respond($form);
            case 'balance':
                $input = kioskApplicationInput($_GET, ['leaveCode' => 'required|string|max:50']);
                respond(kioskProcedureResult($db, 'sp_leave_get_balance', [0, $identityId, $input['leaveCode']]));
            case 'emp-schedule':
                $end = dashboardQuery('endDate');
                respond($end === '' ? ['rows' => [], 'num' => 0, 'msg' => 'No Date To']
                    : kioskProcedureResult($db, 'sp_get_employee_schedules', [0, $identityId, dashboardQuery('startDate'), $end]));
            case 'ref-list':
                respond(kioskProcedureResult($db, 'sp_offset_get_ref_list', [0, $identityId]));
        }
    } catch (Throwable $error) {
        error_log('Kiosk application request failed (' . $type . '): ' . get_class($error) . ' ' . $error->getCode() . ' at ' . basename($error->getFile()) . ':' . $error->getLine());
        respond(['message' => 'The application request could not be completed.'], 503);
    }
    respond(['message' => 'Endpoint not found.'], 404);
}

function kioskApplicationBody(): array
{
    $body = file_get_contents('php://input', false, null, 0, 1048577);
    if ($body === false || strlen($body) > 1048576) {
        respond(['message' => 'The application request is too large.'], 413);
    }
    $data = json_decode($body, true);
    if (!is_array($data) || (array_is_list($data) && $data !== [])) {
        respond(['message' => 'Invalid application request.'], 422);
    }
    return $data;
}

function kioskApplicationInput(array $data, array $fields): array
{
    $valid = [];
    $errors = [];
    foreach ($fields as $field => $rule) {
        $value = $data[$field] ?? null;
        if (is_string($value)) {
            $value = trim($value);
        }
        $rules = explode('|', $rule);
        if ($value === null || $value === '') {
            if (in_array('required', $rules, true)) {
                $errors[$field] = ["The $field field is required."];
            }
            continue;
        }

        foreach ($rules as $check) {
            [$name, $argument] = array_pad(explode(':', $check, 2), 2, '');
            $matches = match ($name) {
                'required', 'nullable' => true,
                'string' => is_string($value),
                'array' => is_array($value),
                'integer' => (is_string($value) || is_int($value)) && filter_var($value, FILTER_VALIDATE_INT) !== false,
                'boolean' => in_array($value, [true, false, 0, 1, '0', '1'], true),
                'in' => is_scalar($value) && in_array((string) $value, explode(',', $argument), true),
                'max' => is_string($value) && preg_match_all('/./us', $value) <= (int) $argument,
                'date_format' => is_string($value) && ($date = DateTimeImmutable::createFromFormat('!' . $argument, $value))
                    && $date->format($argument) === $value,
            };
            if (!$matches) {
                $errors[$field] = ["The $field field is invalid."];
                break;
            }
        }
        $valid[$field] = $value;
    }
    if ($errors !== []) {
        respond(['message' => reset($errors)[0], 'errors' => $errors], 422);
    }
    return $valid;
}

function kioskApplicationError(string $field, string $message): array
{
    return ['rows' => [], 'num' => 1, 'msg' => json_encode(['id' => $field, 'msg' => $message])];
}

function kioskDeductionRequest(PDO $db, string $identityId, string $action): array
{
    $detailsProcedure = 'sp_authority_to_deduct_get_details';
    if ($action === '') {
        return ['pending_list' => kioskProcedureResult($db, 'sp_authority_to_deduct_get_list', [1, $identityId]),
            'history' => kioskProcedureResult($db, 'sp_authority_to_deduct_get_list_history', [1, $identityId])];
    }
    $input = kioskApplicationInput($action === 'details' ? $_GET : kioskApplicationBody(),
        ['formNo' => 'required|string|max:20']);
    $params = [1, $identityId, $input['formNo']];
    if ($action === 'details') {
        return ['details' => kioskProcedureResult($db, $detailsProcedure, $params),
            'company' => kioskProcedureResult($db, $detailsProcedure, [2, '', ''])];
    }
    $pending = kioskProcedureResult($db, 'sp_authority_to_deduct_get_list', [1, $identityId]);
    $row = null;
    foreach ($pending['rows'] as $entry) {
        if ((string) ($entry['formNo'] ?? '') === $input['formNo']) {
            $row = $entry;
            break;
        }
    }
    if ($row === null) {
        respond(['message' => 'Pending deduction form not found.'], 404);
    }
    if ($action === 'decline') {
        return kioskProcedureResult($db, 'sp_authority_to_deduct_decline', $params);
    }

    $appNo = filter_var($row['appNo'] ?? null, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
    if ($appNo === false) {
        respond(['message' => 'The deduction application number is unavailable.'], 422);
    }
    $db->beginTransaction();
    try {
        $acknowledge = kioskProcedureResult($db, 'sp_authority_to_deduct_acknowledge', $params);
        if ((int) $acknowledge['num'] !== 0) {
            $db->rollBack();
            return $acknowledge;
        }
        $deduction = kioskProcedureResult($db, 'sp_authority_to_deduct_add_employee_deduction', [1, $identityId, $appNo]);
        if ((int) $deduction['num'] === 0) {
            $db->commit();
        } else {
            $db->rollBack();
        }
        return ['num' => (int) $deduction['num'], 'msg' => $deduction['msg'], 'acknowledge' => $acknowledge, 'deduction' => $deduction];
    } catch (Throwable $error) {
        if ($db->inTransaction()) {
            $db->rollBack();
        }
        throw $error;
    }
}


const KIOSK_SUBMIT_RULES = [
    'time-entry' => ['r_teAppNo' => 'nullable|string', 'r_teDate' => 'required|date_format:Y-m-d',
        'r_teType' => 'required|string|max:50', 'r_teTime' => 'required|string|max:20',
        'r_location' => 'required|string|max:100', 'r_teReason' => 'required|string|max:200'],
    'overtime' => ['otAppNo' => 'nullable|string', 'ot_type' => 'required|string|max:50', 'ot_location' => 'required|string|max:100',
        'ot_date' => 'required|date_format:Y-m-d', 'ot_from' => 'required|date_format:Y-m-d', 'ot_to' => 'required|date_format:Y-m-d',
        'ot_tot_break' => 'required|string|max:20', 'ot_time_from' => 'required|string|max:20', 'ot_time_to' => 'required|string|max:20',
        'time_tot' => 'required|string|max:20', 'Remarks' => 'required|string|max:200'],
    'leave' => ['id' => 'nullable|string', 'laType' => 'required|string|max:50', 'laBalace' => 'nullable|string|max:50',
        'location' => 'required|string|max:100', 'from_date' => 'required|date_format:Y-m-d', 'to_date' => 'required|date_format:Y-m-d',
        'reason' => 'required|string|max:200', 'schedules' => 'required|string'],
    'offset' => ['r_osAppNo' => 'nullable|string', 'r_osTimeFrom' => 'required|string|max:20', 'r_osTimeTo' => 'required|string|max:20',
        'r_osDateFrom' => 'required|date_format:Y-m-d', 'r_osDateTo' => 'required|date_format:Y-m-d',
        'r_osReason' => 'required|string|max:200', 'r_Reference' => 'nullable|string|max:500', 'r_location' => 'required|string|max:100'],
    'time-adjustment' => ['r_id' => 'nullable|string', 'r_date' => 'required|date_format:Y-m-d', 'r_location' => 'required|string|max:100',
        'r_type' => 'required|string|max:50', 'r_time' => 'required|string|max:20', 'r_reason' => 'required|string|max:200'],
    'official-business' => ['r_id' => 'nullable|string', 'r_type' => 'required|string|max:50', 'r_reason' => 'required|string|max:200',
        'r_inout_date' => 'nullable|date_format:Y-m-d', 'r_inout_time' => 'nullable|string|max:20', 'r_inout_location' => 'nullable|string|max:100',
        'r_days_df' => 'nullable|date_format:Y-m-d', 'r_days_dt' => 'nullable|date_format:Y-m-d', 'json_schedules' => 'nullable|string'],
    'schedule-change' => ['appNo' => 'required|string', 'r_Day' => 'nullable|string|max:50',
        'r_scSchedule' => 'required|string|max:100', 'r_scReason' => 'nullable|string|max:500'],
    'hrd-certificate' => ['appNo' => 'required|string', 'r_dateNeeded' => 'nullable|date_format:Y-m-d',
        'r_certOfemp' => 'required|string|in:checkEWC,checkEWNC,checkHDMF,checkCC,checkOC',
        'r_creditCardApp' => 'required|boolean', 'r_creditCardAppBank' => 'nullable|string|max:200',
        'r_visaApp' => 'required|boolean', 'r_visaAppCtry' => 'nullable|string|max:100',
        'r_visaAppForWhose' => 'nullable|string|in:checkEmp,checkSP,checkSPE', 'r_visaAppForWhoseOtherDetail' => 'nullable|string|max:200',
        'r_visaAppKind' => 'nullable|string|in:checkTR,checkIM,checkSPE2', 'r_visaAppKindOtherDetail' => 'nullable|string|max:200',
        'r_loanApp' => 'required|boolean', 'r_loanAppInstitution' => 'nullable|string|max:200',
        'r_idApp' => 'required|boolean', 'r_idAppHospital' => 'nullable|string|max:200', 'r_idAppHospRecipient' => 'nullable|string|max:200',
        'r_otherPurpose' => 'required|boolean', 'r_otherPurposeDetail' => 'nullable|string|max:200',
        'r_clearanceCert' => 'required|boolean', 'r_otherCert' => 'required|boolean', 'r_otherCertDetail' => 'nullable|string|max:200'],
];

function submitKioskApplication(PDO $db, string $type, int $mode, string $field, string $title, array $user): array
{
    $rules = KIOSK_SUBMIT_RULES[$type];
    $data = kioskApplicationInput(kioskApplicationBody(), ['pint_mode' => 'required|integer|in:0,1'] + $rules);
    $step = (int) $data['pint_mode'];
    $identityId = (string) $user['identityId'];
    $token = $data[array_key_first($rules)] ?? '0';
    $newToken = base64_encode((string) kioskEncrypt('0', $identityId));
    $id = $token === '0' || hash_equals($newToken, $token) ? 0 : kioskOwnApplication($db, $mode, $field, $identityId, $token, false);
    if ($id === '') {
        respond(['message' => 'Pending application not found.'], 404);
    }

    if ($id !== 0) {
        $wizard = kioskProcedureResult($db, 'sp_get_approval', [0, $mode, $id]);
        if ($wizard['num'] !== 0 && $wizard['rows'] === []) {
            return kioskApplicationError($field, 'Could not verify the approval route.');
        }
        $moved = false;
        foreach ($wizard['rows'] as $stepRow) {
            if (in_array(strtoupper(trim((string) ($stepRow['decision'] ?? ''))), ['A', 'APPROVED', 'D', 'REJECTED'], true)) {
                $moved = true;
                break;
            }
        }
        $records = kioskApplicationProcedure($db, 'sp_application_info',
            [0, $mode, $id, $mode === 2 ? $identityId : 0, 'F', '', ''], ['{}']);
        foreach ($records['rows'] as $record) {
            foreach ($record as $key => $value) {
                if (str_ends_with(strtolower((string) $key), 'status') && in_array(strtoupper(trim((string) $value)), ['A', 'APPROVED', 'D', 'REJECTED'], true)) {
                    $moved = true;
                }
            }
        }
        if ($moved) {
            return kioskApplicationError($field, 'An approver has already acted on this application. It cannot be edited.');
        }
    }

    if ($type === 'schedule-change' && $id === 0) {
        kioskApplicationInput($data, ['r_Day' => 'required|date_format:Y-m-d']);
        $day = kioskAssignedScheduleDay($db, $identityId, $data['r_Day']);
        if ($day === null) {
            return kioskApplicationError('r_Day', 'Schedule change is unavailable for this date.');
        }
        if (($day['appStatus'] ?? '') === 'P') {
            return kioskApplicationError('r_Day', 'A schedule change is already pending for this date.');
        }
    }

    $invalid = kioskApplicationBusinessRules($db, $type, $identityId, $data);
    if ($invalid !== null) {
        return $invalid;
    }

    [$procedure, $args, $defaults] = kioskSubmitProcedure($type, $step, $id, $identityId, $data);
    $started = microtime(true);
    $result = kioskApplicationProcedure($db, $procedure, $args, $defaults);
    $activity = $title . ($id === 0 ? ' -> Send Request' : ' -> Update Request');
    $status = $step === 0 ? 'info' : ((int) $result['num'] === 0 ? 'Success' : 'Failed');
    $details = $step === 0 ? 'Validation -> ' . ($result['msg'] ?: 'Yes/No confirmation') : $result['msg'];
    kioskApplicationAudit($db, $user['username'], $activity, $status, $details, $started);
    if ($step === 1 && $result['num'] === 0) {
        kioskNotifyPending($db, $user, $mode, $title, $result['msg']);
    }
    return $result;
}

function kioskApplicationBusinessRules(PDO $db, string $type, string $identityId, array $data): ?array
{
    if ($type === 'overtime' && str_starts_with($data['time_tot'], '-')) {
        return kioskApplicationError('lbl_appTotalTime', 'Invalid OT Total Hours');
    }
    $typeRules = [
        'overtime' => ['sp_dropdown_fill', [0, 0], 'val', 'ot_type', 'appOvertimeType', 'Invalid [OT Type]'],
        'leave' => ['sp_get_user_leave_type', [0, $identityId], 'leaveCode', 'laType', 'appOvertimeType', 'Invalid [Leave Type]'],
        'time-adjustment' => ['sp_dropdown_fill', [2, 0], 'val', 'r_type', 'ddl_type', 'Invalid [Adjustment Type]'],
        'official-business' => ['sp_dropdown_fill', [3, 0], 'val', 'r_type', 'ob_ddl', 'Invalid [OB Type]'],
    ];
    if (isset($typeRules[$type])) {
        [$procedure, $params, $column, $field, $control, $message] = $typeRules[$type];
        if (!kioskApplicationOption($db, $procedure, $params, $column, $data[$field])) {
            return kioskApplicationError($control, $message);
        }
    }
    $location = match ($type) {
        'overtime' => 'ot_location',
        'leave' => 'location',
        'offset', 'time-adjustment' => 'r_location',
        default => null,
    };
    if ($location !== null && !kioskApplicationOption($db, 'sp_get_locations', [0], 'locationCode', $data[$location])) {
        return kioskApplicationError('appLocation', 'Invalid [Location]');
    }
    if ($type === 'leave') {
        $schedules = json_decode($data['schedules'], true);
        $allowed = array_map('strval', array_column(kioskProcedureResult($db, 'sp_dropdown_fill', [1, 0])['rows'], 'val'));
        $error = kioskApplicationError('la_to_date', 'Process denied, Something Wrong in your application');
        if (!is_array($schedules) || !array_is_list($schedules) || $schedules === []) {
            return $error;
        }
        foreach ($schedules as $schedule) {
            $value = is_array($schedule) ? ($schedule['val'] ?? null) : null;
            if (!is_scalar($value) || !in_array((string) $value, $allowed, true)) {
                return $error;
            }
        }
    }
    return null;
}

function kioskSubmitProcedure(string $type, int $step, int|string $id, string $identityId, array $data): array
{
    return match ($type) {
        'time-entry' => ['sp_timeentry_submit_request', [$step, $id, $identityId, $data['r_teDate'], $data['r_teType'],
            $data['r_teTime'], $data['r_location'], $data['r_teReason']], ['[]']],
        'overtime' => ['sp_overtime_submit_request', [$step, $id, $identityId, $data['Remarks'], $data['ot_type'],
            $data['ot_location'], $data['ot_date'], $data['ot_from'], $data['ot_to'], $data['ot_tot_break'],
            $data['ot_time_from'], $data['ot_time_to'], $data['time_tot']], [0, '{}', '[]']],
        'leave' => ['sp_leave_submit_application', [$step, $id, $identityId, $data['laType'], $data['laBalace'] ?? '',
            $data['location'], $data['from_date'], $data['to_date'], $data['reason'], $data['schedules']], ['[]']],
        'offset' => ['sp_offset_submit_request', [$step, $id, $identityId, $data['r_osTimeFrom'], $data['r_osTimeTo'],
            $data['r_osDateFrom'], $data['r_osDateTo'], $data['r_osReason'], $data['r_Reference'] ?? '', $data['r_location']], ['[]']],
        'time-adjustment' => ['sp_time_adj_get_submit_request', [$step, $identityId, $id, $data['r_date'], $data['r_location'],
            $data['r_type'], $data['r_time'], $data['r_reason']], ['[]']],
        'official-business' => ['sp_ob_application_submit_request', [$step, $identityId, $id, $data['r_type'], $data['r_reason'],
            $data['r_inout_date'] ?? '', $data['r_inout_time'] ?? '', $data['r_inout_location'] ?? '',
            $data['r_days_df'] ?? '', $data['r_days_dt'] ?? '', $data['json_schedules'] ?? ''], ['[]']],
        'schedule-change' => ['sp_schedule_change', [$step, $id, $identityId, $data['r_Day'] ?? '',
            $data['r_scSchedule'], $data['r_scReason'] ?? ''], ['[]']],
        'hrd-certificate' => ['sp_hrd_cert_submit', [$step, $id, $identityId, $data['r_dateNeeded'] ?? '', $data['r_certOfemp'],
            (int) $data['r_creditCardApp'], $data['r_creditCardAppBank'] ?? '', (int) $data['r_visaApp'], $data['r_visaAppCtry'] ?? '',
            $data['r_visaAppForWhose'] ?? '', $data['r_visaAppForWhoseOtherDetail'] ?? '', $data['r_visaAppKind'] ?? '',
            $data['r_visaAppKindOtherDetail'] ?? '', (int) $data['r_loanApp'], $data['r_loanAppInstitution'] ?? '',
            (int) $data['r_idApp'], $data['r_idAppHospital'] ?? '', $data['r_idAppHospRecipient'] ?? '',
            (int) $data['r_otherPurpose'], $data['r_otherPurposeDetail'] ?? '', 0,
            (int) $data['r_clearanceCert'], (int) $data['r_otherCert'], $data['r_otherCertDetail'] ?? ''], ['[]']],
    };
}

function dispatchKioskApproval(string $route, string $method): never
{
    $parts = explode('/', $route);
    $type = $parts[1];
    $action = $parts[2] ?? '';
    try {
        $user = kioskIdentity();
        $db = kioskDatabase((string) $user['database']);
        $account = kioskActiveAccount($db, $user);
        if (!$account || $account['pStatus'] === 'T' || (bool) $account['lockedOut']) {
            respond(['message' => 'Unauthenticated'], 401);
        }
        if ($method === 'POST' && (empty($_SESSION['csrf'])
            || !hash_equals($_SESSION['csrf'], $_SERVER['HTTP_X_XSRF_TOKEN'] ?? ''))) {
            respond(['message' => 'Your session token expired. Reload the page and try again.'], 403);
        }

        $identityId = (string) $user['identityId'];
        if ($type === 'clearance-form') {
            respond(kioskClearanceApproval($db, $identityId, $action));
        }

        [$permission, $mode, $numberField, $title] = KIOSK_APPLICATION_TYPES[$type];
        $rights = authProcedure($db, 'sp_get_user_approval_menu', [0, $user['username']]);
        if (!kioskMenuGranted($rights, $permission === 'hrdCert' ? 'hrdcertificate' : $permission)) {
            respond(['message' => 'You do not have access to this approval queue.'], 403);
        }
        switch ($action) {
            case '':
                respond(['pending_list' => kioskApprovalQueue($db, $mode, $numberField, $identityId),
                    'status' => kioskProcedureResult($db, 'sp_dropdown_fill', [4, 0])]);
            case 'history':
                respond(kioskApplicationList($db, $mode, $numberField, $identityId, dashboardQuery('status'),
                    dashboardQuery('df'), dashboardQuery('dt')));
            case 'status-options':
                respond(kioskProcedureResult($db, 'sp_dropdown_fill', [4, 0]));
            case 'details':
                $input = kioskApplicationInput($_GET, ['id' => 'required|string|max:256']);
                $number = kioskApprovalDetailNumber($db, $mode, $identityId, $input['id']);
                $details = $number === null ? [] : kioskApprovalDetails($db, $type, $mode, $identityId, $number);
                if ($details === []) {
                    // A pending assignment can come from the approval stage before an approver is recorded on the row.
                    $queue = kioskApprovalQueue($db, $mode, $numberField, $identityId);
                    foreach ($queue['rows'] as $row) {
                        if (hash_equals($row['enc_id'], $input['id'])) {
                            $queue['rows'] = [$row];
                            $number = (string) ($row[$numberField] ?? $row['r_appNo']);
                            $details = kioskApprovalDetails($db, $type, $mode, $identityId, $number, $queue);
                            break;
                        }
                    }
                }
                if ($details === []) {
                    respond(['message' => 'Application not found.'], 404);
                }
                if ($type === 'hrd-certificate') {
                    $directory = kioskHrdStorage();
                    $details['canAttachPdf'] = $directory !== null;
                    $details['hasPdf'] = $directory !== null && is_file(kioskHrdAttachment($directory, $user['database'], $number));
                }
                respond($details);
            case 'respond':
                $multipart = $type === 'hrd-certificate' && str_starts_with($_SERVER['CONTENT_TYPE'] ?? '', 'multipart/form-data');
                $payload = $multipart ? $_POST : kioskApplicationBody();
                if (array_key_exists('ids', $payload)) {
                    kioskBulkApproval($db, $user, $type, $mode, $numberField, $title, $payload);
                }
                $input = kioskApplicationInput($payload, ['id' => 'required|string|max:256',
                    'val' => 'required|integer|in:0,1', 'pint_mode' => 'required|integer|in:0,1', 'remarks' => 'nullable|string|max:200']);
                $pending = kioskApprovalQueue($db, $mode, $numberField, $identityId);
                foreach ($pending['rows'] as $row) {
                    $number = (string) ($row[$numberField] ?? $row['r_appNo'] ?? '');
                    if ($number !== '' && hash_equals($row['enc_id'], $input['id'])) {
                        $step = (int) $input['pint_mode'];
                        $started = microtime(true);
                        $newAttachment = null;
                        if ($type === 'hrd-certificate' && $step === 1 && (int) $input['val'] === 1) {
                            $lock = $db->prepare('SELECT GET_LOCK(?, 5)');
                            $lock->execute([hash('sha256', $user['database'] . ':hrd:' . $number)]);
                            if ((int) $lock->fetchColumn() !== 1) {
                                respond(['message' => 'The certificate request is already being updated.'], 409);
                            }
                            $latestQueue = kioskApprovalQueue($db, $mode, $numberField, $identityId);
                            if (!in_array($input['id'], array_column($latestQueue['rows'], 'enc_id'), true)) {
                                respond(['message' => 'The request is no longer pending for your approval.'], 404);
                            }
                            $newAttachment = kioskHrdUpload($user, $number, $_FILES['certificate'] ?? null);
                        }
                        try {
                            $result = kioskProcedureResult($db, 'sp_for_approval_response', [
                                $step, $mode, $number, $identityId, (string) $input['val'], $input['remarks'] ?? '',
                            ]);
                        } catch (Throwable $error) {
                            if ($newAttachment !== null) {
                                kioskRollbackHrdUpload($newAttachment);
                            }
                            throw $error;
                        }
                        if ($newAttachment !== null) {
                            if ($result['num'] !== 0) {
                                kioskRollbackHrdUpload($newAttachment);
                            } else {
                                kioskCommitHrdUpload($newAttachment);
                            }
                        }
                        $status = $step === 0 ? 'info' : ($result['num'] === 0 ? 'Success' : 'Failed');
                        kioskApplicationAudit($db, $user['username'], $title . ' -> Approval', $status, $result['msg'], $started);
                        if ($step === 1 && $result['num'] === 0) {
                            $approved = (int) $input['val'] === 1;
                            $attachments = [];
                            if ($type === 'hrd-certificate' && $approved) {
                                $directory = kioskHrdStorage();
                                if ($directory !== null) {
                                    $attachments[] = kioskHrdAttachment($directory, $user['database'], $number);
                                }
                            }
                            kioskNotifyDecision($db, $user, $mode, $title, $number, $approved, $attachments);
                        }
                        respond($result);
                    }
                }
                respond(['message' => 'The request is no longer pending for your approval.'], 404);
        }
    } catch (Throwable $error) {
        error_log('Kiosk approval request failed (' . $type . '): ' . get_class($error) . ' ' . $error->getCode());
        respond(['message' => 'The approval request could not be completed.'], 503);
    }
    respond(['message' => 'Endpoint not found.'], 404);
}

function kioskClearanceApproval(PDO $db, string $identityId, string $action): array
{
    if ($action === '') {
        return ['pending_list' => kioskClearanceQueue($db, $identityId, false)];
    }
    if ($action === 'history') {
        return kioskClearanceQueue($db, $identityId, true);
    }

    $writing = $action === 'respond';
    $payload = $writing ? kioskApplicationBody() : $_GET;
    $employeeField = $writing ? 'cfId' : 'cfid';
    $input = kioskApplicationInput($payload, ['id' => 'required|string|max:256', $employeeField => 'required|string|max:64']);
    $employee = $input[$employeeField];
    $number = null;
    foreach ($writing ? [false] : [false, true] as $history) {
        $list = kioskClearanceQueue($db, $identityId, $history);
        foreach ($list['rows'] as $row) {
            if ((string) ($row['cfID'] ?? '') === $employee && hash_equals($row['enc_id'], $input['id'])) {
                $number = (string) $row['cfAppNo'];
                break 2;
            }
        }
    }
    if ($number === null) {
        respond(['message' => 'Clearance application not found.'], 404);
    }
    $details = kioskAssignedClearanceDetails($db, $identityId, $number, $employee);
    if ($details['rows'] === []) {
        respond(['message' => 'Clearance application not found.'], 404);
    }
    if (!$writing) {
        return ['details' => $details];
    }

    $rows = $payload['clearance'] ?? null;
    if (!is_array($rows) || !array_is_list($rows) || count($rows) !== count($details['rows'])) {
        respond(['message' => 'Enter a response for each assigned clearance item.'], 422);
    }
    $values = [];
    foreach ($rows as $row) {
        if (!is_array($row)) {
            respond(['message' => 'Invalid clearance response.'], 422);
        }
        $item = kioskApplicationInput($row, ['status' => 'nullable|string|in:A,D', 'remarks' => 'nullable|string|max:100']);
        $values[] = [$item['status'] ?? '', $item['remarks'] ?? ''];
    }
    // The existing procedure updates every row for this approver in one operation.
    foreach ($values as $value) {
        if ($value !== $values[0]) {
            respond(['message' => 'Use the same response for items assigned to this clearance approver.'], 422);
        }
    }
    return kioskProcedureResult($db, 'sp_insert_clearance_status', [1, $number, $identityId, $employee, ...$values[0]]);
}

function kioskAuthenticatedAccount(): array
{
    $user = kioskIdentity();
    $db = kioskDatabase($user['database']);
    $account = kioskLoginAccount($db, $user['username']);
    if (!$account || (string) $account['identityid'] !== $user['identityId'] || $account['usertype'] !== 'user'
        || $account['pStatus'] === 'T' || (int) $account['access_locked'] !== 0) {
        respond(['message' => 'Unauthenticated'], 401);
    }
    return [$user, $db, $account];
}

function kioskRequireCsrf(): void
{
    if (empty($_SESSION['csrf']) || !hash_equals($_SESSION['csrf'], $_SERVER['HTTP_X_XSRF_TOKEN'] ?? '')) {
        respond(['message' => 'Your session token expired. Reload the page and try again.'], 403);
    }
}

function kioskPasswordInput(array $input, string $key): string
{
    $value = $input[$key] ?? null;
    if (!is_string($value) || $value === '' || strlen($value) > 1024) {
        respond(kioskApplicationError($key, 'Enter a password.'), 422);
    }
    return $value;
}

function kioskVerifyCurrentPassword(array $account, string $password, string $field): void
{
    startKioskSession();
    $attempts = $_SESSION['passwordRecheck'] ?? ['until' => 0, 'count' => 0];
    if ($attempts['until'] < time()) {
        $attempts = ['until' => time() + 900, 'count' => 0];
    }
    if ($attempts['count'] >= 5) {
        session_write_close();
        respond(['message' => 'Too many attempts. Try again in 15 minutes.'], 429);
    }
    $encrypted = kioskEncrypt($password, $account['username']);
    if ($encrypted === false || !hash_equals((string) $account['password'], base64_encode($encrypted))) {
        $attempts['count']++;
        $_SESSION['passwordRecheck'] = $attempts;
        session_write_close();
        respond(kioskApplicationError($field, 'Incorrect password.'), 422);
    }
    unset($_SESSION['passwordRecheck']);
    session_write_close();
}

function kioskNewPasswordHash(PDO $db, array $account, string $password, string $confirm): string
{
    $min = (int) (authProcedure($db, 'sp_portal_get_security_settings', [2])[0]['passwordLength'] ?? 10);
    $complex = authProcedure($db, 'sp_portal_get_security_settings', [0])[0]['passwordComplexEnabled'] ?? 0;
    $reuse = (int) (authProcedure($db, 'sp_portal_get_security_settings', [3])[0]['passwordReuseRestriction'] ?? 0);
    if ($password !== $confirm || strlen($password) < $min) {
        throw new DomainException("Enter matching passwords with at least $min characters.");
    }
    if (in_array(strtolower((string) $complex), ['true', '1'], true)
        && (!preg_match('/[a-z]/', $password) || !preg_match('/[A-Z]/', $password)
            || !preg_match('/[0-9]/', $password) || !preg_match('/[^a-zA-Z0-9\s]/', $password))) {
        throw new DomainException('Include an uppercase letter, a lowercase letter, a number and a special character.');
    }
    $encrypted = kioskEncrypt($password, $account['username']);
    if ($encrypted === false) {
        throw new RuntimeException('Password encoding is unavailable.');
    }
    $encoded = base64_encode($encrypted);
    if (strlen($encoded) > 100) {
        throw new DomainException('The password is too long for this account.');
    }
    $used = (int) (authProcedure($db, 'sp_portal_get_user_password_logs', [0, $account['username'], $encoded])[0]['passwordCount'] ?? 0);
    if (hash_equals((string) $account['password'], $encoded) || $used > $reuse) {
        throw new DomainException('Choose a password you have not recently used.');
    }
    return $encoded;
}

function nativeSetInitialPassword(): never
{
    $pending = $_SESSION['pendingPassword'] ?? [];
    if (($pending['until'] ?? 0) <= time()) {
        unset($_SESSION['pendingPassword']);
        respond(['num' => 1, 'msg' => 'Your session expired. Sign in again.'], 401);
    }
    $db = kioskDatabase($pending['database']);
    $account = kioskLoginAccount($db, $pending['username']);
    if (!$account || $account['usertype'] !== 'user' || $account['pStatus'] === 'T'
        || (int) $account['access_locked'] !== 0
        || !hash_equals($pending['credential'], hash('sha256', (string) $account['password']))) {
        unset($_SESSION['pendingPassword']);
        respond(['num' => 1, 'msg' => 'Your session expired. Sign in again.'], 401);
    }
    $data = kioskApplicationBody();
    try {
        $hash = kioskNewPasswordHash($db, $account, kioskPasswordInput($data, 'nPass'), kioskPasswordInput($data, 'cPass'));
        kioskStorePassword($db, $account, $hash, true);
    } catch (DomainException $error) {
        respond(['num' => 1, 'msg' => $error->getMessage()]);
    }
    unset($_SESSION['pendingPassword']);
    session_regenerate_id(true);
    respond(['num' => 0, 'msg' => 'Password updated successfully.']);
}

function dispatchKioskProfile(string $route, string $method): never
{
    try {
        [$user, $db, $account] = kioskAuthenticatedAccount();
        $id = $user['identityId'];
        if ($method === 'GET') {
            if ($route === 'profile/payroll/ytd') {
                $year = kioskApplicationInput($_GET, ['year' => 'required|integer'])['year'];
                if ($year < 1900 || $year > 2100) {
                    respond(['message' => 'Enter a valid tax year.'], 422);
                }
                respond(['year' => (string) $year,
                    'details' => kioskProcedureResult($db, 'sp_emp_ytd_get_details', [0, $id, $year]),
                    'summary' => kioskProcedureResult($db, 'sp_emp_ytd_get_summary', [0, $id, $year])]);
            }
            respond(match ($route) {
                'profile/details' => kioskProfileDetails($db, $id),
                'profile/payroll' => kioskProfilePayroll($db, $id),
                'profile/face-recognition/templates' => kioskProcedureResult($db, 'sp_faceDetails', [2, $user['username'], '[]']),
            });
        }
        kioskRequireCsrf();
        $data = kioskApplicationBody();
        if ($route === 'profile/change-password') {
            kioskVerifyCurrentPassword($account, kioskPasswordInput($data, 'currentPassword'), 'currentPassword');
            $encoded = kioskNewPasswordHash($db, $account, kioskPasswordInput($data, 'newPassword'),
                kioskPasswordInput($data, 'newPassword2'));
            kioskStorePassword($db, $account, $encoded);
            startKioskSession();
            $_SESSION = ['csrf' => $_SESSION['csrf']];
            session_regenerate_id(true);
            respond(['success' => true, 'message' => 'Password updated successfully.']);
        }
        if ($route === 'profile/face-recognition/save') {
            kioskVerifyCurrentPassword($account, kioskPasswordInput($data, 'password'), 'password');
            $raw = $data['faceData'] ?? null;
            $templates = is_string($raw) && strlen($raw) <= 40000 ? json_decode($raw, true, 8) : null;
            if (!is_array($templates) || !array_is_list($templates) || count($templates) !== 1
                || ($templates[0]['label'] ?? null) !== $user['username']) {
                respond(['message' => 'Invalid face template.'], 422);
            }
            $descriptors = $templates[0]['descriptors'] ?? null;
            if (!is_array($descriptors) || !array_is_list($descriptors) || count($descriptors) < 1 || count($descriptors) > 10) {
                respond(['message' => 'Invalid face descriptors.'], 422);
            }
            foreach ($descriptors as $vector) {
                if (!is_array($vector) || !array_is_list($vector) || count($vector) !== 128) {
                    respond(['message' => 'Invalid face descriptor.'], 422);
                }
                foreach ($vector as $element) {
                    if ((!is_float($element) && !is_int($element)) || !is_finite($element)) {
                        respond(['message' => 'Invalid face descriptor.'], 422);
                    }
                }
            }
            respond(kioskProcedureResult($db, 'sp_faceDetails', [0, $user['username'],
                json_encode([['label' => $user['username'], 'descriptors' => $descriptors]], JSON_THROW_ON_ERROR)]));
        }
        if ($route === 'profile/details/save') {
            respond(kioskSaveProfileDetails($db, $id, $data));
        }
        $section = explode('/', $route)[1] ?? '';
        if (isset(KIOSK_PROFILE_SECTIONS[$section])) {
            respond(kioskSaveProfileSection($db, $section, $id, $data));
        }
    } catch (DomainException $error) {
        respond(kioskApplicationError('newPassword', $error->getMessage()), 422);
    } catch (Throwable $error) {
        error_log('Kiosk profile request failed: ' . $error->getCode());
        respond(['message' => 'The profile request could not be completed.'], 503);
    }
    respond(['message' => 'Endpoint not found.'], 404);
}

function dispatchKioskOnlineDtr(): never
{
    try {
        [$user, $db] = kioskAuthenticatedAccount();
        kioskRequireCsrf();
        if ((int) $db->query('SELECT enableOnlineDtr FROM companysetting LIMIT 1')->fetchColumn() !== 1) {
            respond(['message' => 'Online DTR is disabled for this company.'], 403);
        }
        $data = kioskApplicationInput(kioskApplicationBody(), ['pint_mode' => 'required|integer|in:0,1',
            'dtrType' => 'required|string|max:200', 'geo' => 'required|string|max:200']);
        foreach (dashboardProcedure($db, 'sp_dropdown_fill', [6, 0]) as $row) {
            $encoded = kioskEncrypt((string) $row['val'], $user['identityId']);
            if ($encoded !== false && hash_equals(base64_encode($encoded), $data['dtrType'])) {
                respond(kioskProcedureResult($db, 'sp_dtr_logs_insert',
                    [(int) $data['pint_mode'], $row['val'], $user['identityId'], $data['geo']]));
            }
        }
        respond(kioskApplicationError('dtrType', 'Select a valid DTR type.'), 422);
    } catch (Throwable $error) {
        error_log('Kiosk online DTR request failed: ' . $error->getCode());
        respond(['message' => 'The DTR request could not be completed.'], 503);
    }
}



function dispatchKioskReports(string $route, string $method): never
{
    try {
        [$user, $db, $account] = kioskAuthenticatedAccount();
        if ($route === 'reports/signatories') {
            $result = kioskProcedureResult($db, 'sp_get_signatories', [0]);
            $result['rows'] = array_map(static fn (array $row): array =>
                array_intersect_key($row, array_flip(['signatoriesCode', 'signatoriesName', 'signatoriesPosition'])),
                $result['rows']);
            respond($result);
        }
        if ($method !== 'POST') {
            respond(['message' => 'Endpoint not found.'], 404);
        }
        kioskRequireCsrf();
        $id = $user['identityId'];
        $data = kioskApplicationBody();
        $params = ['EmployeeId' => $id, 'database' => $user['database']];
        if (in_array($route, ['reports/payslip-record/link', 'reports/13th-month-pay/link'], true)) {
            $code = kioskApplicationInput($data, ['code' => 'required|string|max:100'])['code'];
            kioskVerifyCurrentPassword($account, kioskPasswordInput($data, 'password'), 'password');
            if ($route === 'reports/payslip-record/link') {
                $record = $db->prepare("SELECT ep.batchId, CONCAT(vpp.payrollPeriodPayDate, '|', vpp.payrollPeriodId) AS PSPayDate,
                        ga.username FROM employeepayslip ep
                    JOIN v_payrollperiod vpp ON ep.payrollPeriod = vpp.payrollPeriod
                    JOIN groupauthorization ga ON ep.batchId = ga.payrollGroup
                    WHERE ep.code = ? AND ep.identityId = ? LIMIT 1");
                $record->execute([$code, $id]);
                $row = $record->fetch();
                if (!$row || empty($row['PSPayDate'])) {
                    respond(['message' => 'Payslip record not found.'], 404);
                }
                $params += ['reportSource' => '~/Reports/Payslip.rpt', 'PSPayDate' => $row['PSPayDate'],
                    'Department' => '', 'CostCenterCode' => '', 'PayrollGrp' => $row['batchId'], 'UserName' => $row['username']];
            } else {
                $row = kioskProcedureResult($db, 'sp_rpt_get_employee_nthmonth', [1, $code, '', ''])['rows'][0] ?? [];
                if ((string) ($row['identityId'] ?? '') !== $id || empty($row['payoutdate'])) {
                    respond(['message' => '13th month payslip record not found.'], 404);
                }
                $params += ['reportSource' => '~/Reports/13thMonthPayslip.rpt', 'PayDate' => $row['payoutdate'],
                    'PayrollGrp' => $row['payrollGroup'], 'UserName' => $id];
            }
        } else {
            $signatory = kioskApplicationInput($data, ['signatory' => 'nullable|string|max:100'])['signatory'] ?? '';
            if ($signatory !== '') {
                $rows = kioskProcedureResult($db, 'sp_get_signatories', [0])['rows'];
                if (!in_array($signatory, array_map('strval', array_column($rows, 'signatoriesCode')), true)) {
                    respond(kioskApplicationError('signatory', 'Select a valid signatory.'), 422);
                }
            }
            if ($route === 'reports/2307/link') {
                $dates = kioskApplicationInput($data, ['dateFrom' => 'required|date_format:Y-m-d',
                    'dateTo' => 'required|date_format:Y-m-d']);
                if ($dates['dateFrom'] > $dates['dateTo']) {
                    respond(kioskApplicationError('dateTo', 'Enter an end date on or after the start date.'), 422);
                }
                $params += ['reportSource' => '~/Reports/BIR2307.rpt', 'DateFrom' => $dates['dateFrom'], 'DateTo' => $dates['dateTo']];
            } elseif ($route === 'reports/2316/link') {
                $year = kioskApplicationInput($data, ['taxYear' => 'required|integer'])['taxYear'];
                if ($year < 1900 || $year > 2100) {
                    respond(kioskApplicationError('taxYear', 'Enter a valid tax year.'), 422);
                }
                $params += ['reportSource' => '~/Reports/BIR2316FinalTax.rpt', 'YYYY' => $year];
            } else {
                respond(['message' => 'Endpoint not found.'], 404);
            }
            $row = kioskProcedureResult($db, 'sp_get_payslip_param', [$id])['rows'][0] ?? [];
            if (empty($row['batchId'])) {
                respond(['message' => 'Payroll group not found for this employee.'], 404);
            }
            $params += ['PayrollGrp' => $row['batchId'], 'Signatory1' => $signatory, 'UserName' => $row['username'] ?? ''];
        }
        respond(['url' => kioskCreateReportLink($db, $params)]);
    } catch (Throwable $error) {
        error_log('Kiosk report request failed: ' . $error->getCode());
        respond(['message' => 'The report viewer or report data is unavailable.'], 503);
    }
}



function kioskRecoveryRateLimit(string $database, string $email): bool
{
    $path = sys_get_temp_dir() . '/pf-kiosk-recovery-' . hash('sha256', __DIR__) . '.json';
    $stream = fopen($path, 'c+b');
    if ($stream === false) {
        throw new RuntimeException('Recovery rate limiter unavailable.');
    }
    try {
        if (!flock($stream, LOCK_EX)) {
            throw new RuntimeException('Recovery rate limiter unavailable.');
        }
        $buckets = json_decode(stream_get_contents($stream), true) ?? [];
        $now = time();
        $buckets = array_filter($buckets, static fn (array $bucket): bool => $bucket['until'] > $now);
        $limits = [
            hash('sha256', 'address:' . $database . ':' . strtolower($email)) => 3,
            hash('sha256', 'ip:' . ($_SERVER['REMOTE_ADDR'] ?? 'unknown')) => 15,
        ];
        foreach ($limits as $key => $limit) {
            if (($buckets[$key]['count'] ?? 0) >= $limit) {
                return false;
            }
        }
        foreach ($limits as $key => $limit) {
            $buckets[$key] ??= ['until' => $now + 3600, 'count' => 0];
            ++$buckets[$key]['count'];
        }
        if (!rewind($stream) || !ftruncate($stream, 0)
            || !fwrite($stream, json_encode($buckets, JSON_THROW_ON_ERROR)) || !fflush($stream)) {
            throw new RuntimeException('Recovery rate limiter unavailable.');
        }
        return true;
    } finally {
        fclose($stream);
    }
}

function dispatchKioskPasswordRecovery(string $route): never
{
    startKioskSession();
    kioskRequireCsrf();
    try {
        $data = kioskApplicationBody();
        if ($route === 'auth/forgot-password/email') {
            unset($_SESSION['passwordRecovery']);
            $database = $data['database'] ?? null;
            $email = $data['email'] ?? null;
            if (!is_string($database) || !preg_match('/\A[A-Za-z0-9_]{1,64}\z/', $database)
                || !is_string($email) || strlen($email) > 254 || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
                respond(['message' => 'Select a database and enter a valid email address.'], 422);
            }
            $sender = kioskConfig('KIOSK_MFA_FROM');
            if (!filter_var($sender, FILTER_VALIDATE_EMAIL)) {
                respond(['message' => 'Password recovery email is unavailable. Contact your administrator.'], 503);
            }
            if (!kioskRecoveryRateLimit($database, $email)) {
                respond(['message' => 'Too many requests. Try again later.'], 429);
            }
            $otp = sprintf('%06d', random_int(0, 999999));
            $reference = strtoupper(bin2hex(random_bytes(4)));
            $referenceResponse = ['success' => true, 'refno' => $reference, 'maxAttempts' => 5, 'attemptsRemaining' => 5];
            $account = null;
            if (kioskLoginDatabaseAllowed($database)) {
                $db = kioskDatabase($database);
                $account = kioskPasswordRecoveryAccount($db, $email);
            }
            session_regenerate_id(true);
            if (!$account) {
                // Invalid addresses follow the same verification flow with an undisclosed code.
                $_SESSION['passwordRecovery'] = ['hash' => password_hash($otp, PASSWORD_DEFAULT), 'until' => time() + 300,
                    'attempts' => 0];
                respond($referenceResponse);
            }
            if (!mail($email, 'Payfactor password recovery code', "Code: $otp\nReference: $reference\nExpires in five minutes.",
                ['From' => $sender])) {
                error_log('Kiosk password recovery email delivery failed.');
                respond($referenceResponse);
            }
            $_SESSION['passwordRecovery'] = ['database' => $database, 'email' => $email, 'username' => $account['username'],
                'credential' => hash('sha256', (string) $account['password']), 'hash' => password_hash($otp, PASSWORD_DEFAULT),
                'until' => time() + 300, 'attempts' => 0];
            respond($referenceResponse);
        }
        $pending = $_SESSION['passwordRecovery'] ?? [];
        if (($pending['until'] ?? 0) <= time()) {
            unset($_SESSION['passwordRecovery']);
            respond(['message' => 'Request a new verification code.'], 422);
        }
        if ($route === 'auth/forgot-password/verify-otp') {
            $otp = $data['otp'] ?? null;
            if (!is_string($otp) || !preg_match('/\A\d{6}\z/', $otp) || !isset($pending['hash'])) {
                respond(['message' => 'Enter the six-digit verification code.'], 422);
            }
            if (!password_verify($otp, $pending['hash']) || !isset($pending['username'])) {
                $remaining = 4 - $pending['attempts'];
                if ($remaining <= 0) {
                    unset($_SESSION['passwordRecovery']);
                    respond(['message' => 'Too many attempts. Request a new code.', 'attemptsRemaining' => 0], 429);
                }
                $_SESSION['passwordRecovery']['attempts']++;
                respond(['message' => 'Invalid verification code.', 'attemptsRemaining' => $remaining], 422);
            }
            unset($_SESSION['passwordRecovery']['hash']);
            $_SESSION['passwordRecovery']['verified'] = true;
            session_regenerate_id(true);
            respond(['success' => true]);
        }
        if (empty($pending['verified'])) {
            respond(['message' => 'Verify your code before setting a new password.'], 403);
        }
        $db = kioskDatabase($pending['database']);
        $account = kioskPasswordRecoveryAccount($db, $pending['email']);
        if (!$account || $account['username'] !== $pending['username']
            || !hash_equals($pending['credential'], hash('sha256', (string) $account['password']))) {
            unset($_SESSION['passwordRecovery']);
            respond(['message' => 'Request a new verification code.'], 422);
        }
        $hash = kioskNewPasswordHash($db, $account, kioskPasswordInput($data, 'newPassword'),
            kioskPasswordInput($data, 'confirmPassword'));
        kioskStorePassword($db, $account, $hash, true);
        $_SESSION = ['csrf' => $_SESSION['csrf']];
        session_regenerate_id(true);
        respond(['success' => true, 'message' => 'Password updated successfully.']);
    } catch (DomainException $error) {
        respond(['message' => $error->getMessage()], 422);
    } catch (Throwable $error) {
        error_log('Kiosk password recovery failed: ' . $error->getCode());
        respond(['message' => 'Password recovery is temporarily unavailable.'], 503);
    }
}



function dispatchKioskDashboardPreferences(string $method): never
{
    try {
        [$user, $db] = kioskAuthenticatedAccount();
        $id = $user['identityId'];
        $approver = kioskApprover($db, $user['username']);
        $list = kioskDashboardPreferenceRows($db, $id, $approver);
        if ($method === 'GET') {
            respond(['preferences' => array_values($list)]);
        }
        kioskRequireCsrf();
        $data = kioskApplicationBody();
        if (($data['reset'] ?? false) === true) {
            $result = kioskProcedureResult($db, 'sp_user_dashboard_settings', [1, $id, '[]']);
            if ($result['num'] !== 0) {
                throw new RuntimeException('Dashboard reset failed.');
            }
            respond(['success' => true]);
        }
        $preferences = $data['preferences'] ?? null;
        if (!is_array($preferences) || $preferences === [] || count($preferences) > count($list)) {
            respond(['message' => 'Select valid dashboard preferences.'], 422);
        }
        foreach ($preferences as $key => $visible) {
            if (!isset($list[$key]) || !is_bool($visible)) {
                respond(['message' => 'Select valid dashboard preferences.'], 422);
            }
        }
        $db->beginTransaction();
        try {
            $update = $db->prepare('UPDATE user_dashboard_settings SET visibility = ? WHERE identityId = ? AND id = ?');
            foreach ($preferences as $key => $visible) {
                $update->execute([(int) $visible, $id, $key]);
            }
            $db->commit();
        } catch (Throwable $error) {
            $db->rollBack();
            throw $error;
        }
        respond(['success' => true]);
    } catch (Throwable $error) {
        error_log('Kiosk dashboard preferences failed: ' . $error->getCode());
        respond(['message' => 'Dashboard preferences are unavailable.'], 503);
    }
}



function kioskBulkApproval(PDO $db, array $user, string $type, int $mode, string $field, string $title, array $data): never
{
    if ($type === 'hrd-certificate') {
        respond(['message' => 'Review HRD certificate requests individually.'], 422);
    }
    $ids = $data['ids'] ?? null;
    if (!is_array($ids) || !array_is_list($ids) || count($ids) < 1 || count($ids) > 50) {
        respond(['message' => 'Select between 1 and 50 pending requests.'], 422);
    }
    $decision = kioskApplicationInput($data, ['val' => 'required|integer|in:0,1', 'remarks' => 'nullable|string|max:100',
        'itemRemarks' => 'nullable|array']);
    $itemRemarks = $decision['itemRemarks'] ?? [];
    $pending = kioskApprovalQueue($db, $mode, $field, $user['identityId']);
    $available = array_column($pending['rows'], null, 'enc_id');
    $selected = [];
    foreach ($ids as $token) {
        if (!is_string($token) || strlen($token) > 256 || !isset($available[$token])) {
            respond(['message' => 'One or more requests are no longer pending. Refresh the approval queue.'], 409);
        }
        $row = $available[$token];
        $number = (string) ($row[$field] ?? $row['r_appNo'] ?? '');
        if ($number === '' || (int) ($row['approverLocked'] ?? 0) === 1) {
            respond(['message' => 'The selection includes a payroll-locked request.'], 409);
        }
        // Keep the submitted row token alongside the application number so per-row remarks
        // can be read from the same token-keyed payload sent by the React table.
        $selected[$number] = $token;
    }

    if ((int) $decision['val'] === 0) {
        foreach ($selected as $number => $token) {
            $remark = is_string($token) ? ($itemRemarks[$token] ?? null) : null;
            if (!is_string($remark) || trim($remark) === '' || strlen($remark) > 100) {
                respond(['message' => 'Enter rejection remarks for every selected request.'], 422);
            }
            $itemRemarks[$number] = trim($remark);
        }
    }

    // Match the legacy validate_request(mode 14) payload: one bulk procedure call
    // with AppNo and the per-item rejection remark included in each item.
    $items = [];
    foreach ($selected as $number => $token) {
        $number = (string) $number;
        $items[] = ['id' => $token, 'AppNo' => $number,
            'remarks' => (int) $decision['val'] === 0 ? $itemRemarks[$number] : ($decision['remarks'] ?? '')];
    }
    $result = kioskProcedureResult($db, 'sp_selected_items_response', [0, $user['identityId'], $mode,
        (int) $decision['val'] === 1 ? 'A' : 'D', json_encode($items, JSON_THROW_ON_ERROR)]);
    $successCount = $result['num'] === 0 ? count($selected) : 0;
    $failed = $result['num'] === 0 ? [] : array_map('strval', array_keys($selected));
    $notificationFailed = [];
    foreach ($result['num'] === 0 ? array_keys($selected) : [] as $number) {
        $number = (string) $number;
        $started = microtime(true);
        try {
            if (!kioskNotifyDecision($db, $user, $mode, $title, $number, (int) $decision['val'] === 1)) {
                $notificationFailed[] = $number;
            }
            kioskApplicationAudit($db, $user['username'], $title . ' -> Approval',
                'Success', $result['msg'], $started);
        } catch (Throwable $error) {
            error_log('Kiosk bulk approval notification item failed (' . get_class($error) . ': ' . $error->getCode() . ').');
            $notificationFailed[] = $number;
        }
    }
    respond(['updated' => $successCount, 'failed' => $failed, 'notificationFailed' => $notificationFailed]);
}



function kioskLeaveCancellationAllowed(array $row): bool
{
    return kioskConfig('DB_OWNER') === 'msipf' && ($row['laStatus'] ?? '') === 'A'
        && (string) ($row['laDateFrom'] ?? '') > date('Y-m-d');
}

function kioskApprovedLeave(PDO $db, string $identityId, string $token): ?array
{
    $number = kioskApprovalDetailNumber($db, 1, $identityId, $token, false);
    if ($number === null) {
        return null;
    }
    $query = $db->prepare('SELECT laAppNo, laStatus, laDateFrom FROM leaveapplicationform WHERE laAppNo = ? AND laID = ?');
    $query->execute([$number, $identityId]);
    $row = $query->fetch();
    return $row && $row['laStatus'] === 'A' ? $row : null;
}

function kioskCancelApprovedLeave(PDO $db, array $user, array $data): never
{
    $input = kioskApplicationInput($data, ['id' => 'required|string|max:256', 'remarks' => 'required|string|max:100']);
    if (kioskConfig('DB_OWNER') !== 'msipf') {
        respond(['message' => 'Approved leave cancellation is unavailable for this company.'], 403);
    }
    $id = $user['identityId'];
    $lockId = hash('sha256', $user['database'] . ':leave:' . $input['id']);
    $lock = $db->prepare('SELECT GET_LOCK(?, 5)');
    $lock->execute([$lockId]);
    if ((int) $lock->fetchColumn() !== 1) {
        respond(['message' => 'The leave request is being updated. Try again.'], 409);
    }
    $leave = kioskApprovedLeave($db, $id, $input['id']);
    if (!$leave || !kioskLeaveCancellationAllowed($leave)) {
        respond(['message' => 'The approved leave request can no longer be cancelled.'], 409);
    }
    respond(kioskProcedureResult($db, 'sp_approved_request_cancel', [1, 1, $leave['laAppNo'], $input['remarks'], $id]));
}



function dispatchKioskCaptcha(): never
{
    $payload = kioskApplicationBody();
    $database = $payload['database'] ?? null;
    if (!is_string($database) || !preg_match('/\A[A-Za-z0-9_]{1,64}\z/', $database) || !kioskLoginDatabaseAllowed($database)) {
        respond(['message' => 'Select a valid database.'], 422);
    }
    unset($_SESSION['loginCaptcha']);
    $settings = kioskLoginSettings(kioskDatabase($database));
    if (!$settings) {
        throw new RuntimeException('Sign-in settings unavailable.');
    }
    if ((int) $settings['enableCaptcha'] === 0) {
        respond(['required' => false]);
    }
    if (!function_exists('imagecreatetruecolor')) {
        respond(['message' => 'The sign-in verification image is unavailable.'], 503);
    }
    $issued = $_SESSION['captchaIssued'] ?? [];
    $issued = array_values(array_filter($issued, static fn (int $time): bool => $time > time() - 60));
    if (count($issued) >= 12) {
        respond(['message' => 'Too many code requests. Try again in one minute.'], 429);
    }
    $issued[] = time();
    $_SESSION['captchaIssued'] = $issued;
    $alphabet = '2346789ACDEFGHJKMNPQRTUVWXY';
    $code = '';
    $image = imagecreatetruecolor(182, 54);
    imagefill($image, 0, 0, imagecolorallocate($image, 241, 246, 251));
    for ($i = 0; $i < 6; $i++) {
        $letter = $alphabet[random_int(0, strlen($alphabet) - 1)];
        $code .= $letter;
        $tile = imagecreatetruecolor(20, 24);
        $background = imagecolorallocate($tile, 241, 246, 251);
        imagefill($tile, 0, 0, $background);
        imagestring($tile, 5, 4, 3, $letter, imagecolorallocate($tile, 17, random_int(35, 70), 100));
        $rotated = imagerotate($tile, random_int(-28, 28), $background);
        imagecopyresampled($image, $rotated, 4 + 29 * $i, random_int(4, 15), 29, 31, 0, 0,
            imagesx($rotated), imagesy($rotated));
    }
    for ($i = 0; $i < 16; $i++) {
        $color = imagecolorallocatealpha($image, random_int(40, 170), random_int(70, 170), 180, 65);
        imageline($image, random_int(0, 181), random_int(0, 53), random_int(0, 181), random_int(0, 53), $color);
    }
    ob_start();
    imagepng($image);
    $png = ob_get_clean();
    $_SESSION['loginCaptcha'] = ['database' => $database, 'until' => time() + 180,
        'hash' => password_hash($code, PASSWORD_DEFAULT)];
    respond(['required' => true, 'image' => 'data:image/png;base64,' . base64_encode($png)]);
}




function dispatchKioskEmployeeClearance(string $method, PDO $db, string $id): never
{
    $list = kioskProcedureResult($db, 'sp_clearance_get_form_list', [1, $id]);
    if ($list['num'] !== 0) {
        throw new RuntimeException('Clearance records unavailable.');
    }
    $columns = $db->query("SHOW COLUMNS FROM clearanceform LIKE 'cfAcknowledgeTag'");
    $canAcknowledge = (bool) $columns->fetch();
    $acknowledged = false;
    if ($canAcknowledge && $list['rows'] !== []) {
        $tags = kioskProcedureResult($db, 'sp_clearance_get_form_list', [2, $id])['rows'];
        $acknowledged = $tags !== [] && array_unique(array_map('intval', array_column($tags, 'cfAcknowledgeTag'))) === [1];
    }
    if ($method === 'POST') {
        if (!$canAcknowledge || $list['rows'] === []) {
            respond(['message' => 'Clearance acknowledgment is unavailable.'], 409);
        }
        if (!$acknowledged) {
            $result = kioskProcedureResult($db, 'sp_acknowledge_clearance', [1, $id]);
            if ($result['num'] !== 0) {
                throw new RuntimeException('Clearance acknowledgment failed.');
            }
        }
        respond(['success' => true]);
    }
    respond(['rows' => $list['rows'], 'canAcknowledge' => $canAcknowledge && $list['rows'] !== [],
        'acknowledged' => $acknowledged]);
}

function dispatchKioskAppraisalList(PDO $db, string $id): never
{
    $result = kioskProcedureResult($db, 'sp_portal_appraisal_get_application', [2, $id, '']);
    if ($result['num'] !== 0) {
        throw new RuntimeException('Appraisal records unavailable.');
    }
    $fields = array_flip(['afAppNo', 'afName', 'afAppDate', 'afReviewDateFrom', 'afReviewDateTo', 'afStatus',
        'perfomanceRatings', 'performanceEquivalent', 'performanceComments']);
    respond(['rows' => array_map(static fn (array $row): array => array_intersect_key($row, $fields), $result['rows'])]);
}




function dispatchKioskAnnouncementComposer(string $method): never
{
    try {
        [$user, $db] = kioskAuthenticatedAccount();
        if (!kioskApprover($db, $user['username'])) {
            respond(['message' => 'Only approvers can publish announcements.'], 403);
        }
        $departments = authProcedure($db, 'sp_dropdown_fill', [5, 0]);
        if ($method === 'GET') {
            $department = dashboardQuery('department');
            if ($department !== '' && !in_array($department, array_map('strval', array_column($departments, 'departmentCode')), true)) {
                respond(['message' => 'Select a valid department.'], 422);
            }
            $rows = authProcedure($db, 'sp_get_user_per_department', [0, $department, $user['identityId']]);
            respond(['departments' => array_map(static fn (array $row): array =>
                ['value' => (string) $row['departmentCode'], 'label' => $row['departmentName']], $departments),
                'recipients' => array_map(static fn (array $row): array => ['value' => (string) $row['identityId'],
                    'label' => trim((string) $row['Fullname']) ?: (string) $row['identityId']], $rows)]);
        }

        kioskRequireCsrf();
        $body = kioskApplicationBody();
        $input = kioskApplicationInput($body, ['subject' => 'required|string|max:100', 'message' => 'required|string|max:4000000']);
        $recipients = $body['recipients'] ?? null;
        if (!is_array($recipients) || !array_is_list($recipients) || $recipients === [] || count($recipients) > 500) {
            respond(['message' => 'Select between 1 and 500 recipients.'], 422);
        }
        $available = array_map('strval', array_column(authProcedure($db, 'sp_get_user_per_department',
            [0, '', $user['identityId']]), 'identityId'));
        foreach ($recipients as $recipient) {
            if (!is_string($recipient) || str_contains($recipient, ',') || !in_array($recipient, $available, true)) {
                respond(['message' => 'The recipient list contains an unavailable employee.'], 422);
            }
        }
        $result = kioskProcedureResult($db, 'sp_portal_announcement', [0, 0, '', $input['subject'],
            kioskAnnouncementHtml($input['message']),
            implode(',', array_unique($recipients)), $user['identityId']]);
        if ($result['num'] !== 0) {
            respond(['message' => 'The announcement could not be published.'], 422);
        }
        respond(['success' => true], 201);
    } catch (Throwable $error) {
        error_log('Kiosk announcement composer failed: ' . $error->getCode());
        respond(['message' => 'The announcement request could not be completed.'], 503);
    }
}

function kioskAnnouncementHtml(string $html): string
{
    $allowedTags = '<a><b><blockquote><br><div><em><h1><h2><h3><hr><i><img><li><ol><p><s><span><strike><strong><table><tbody><td><th><thead><tr><u>';
    $html = strip_tags($html, $allowedTags);
    $previousErrors = libxml_use_internal_errors(true);
    $document = new DOMDocument('1.0', 'UTF-8');
    $document->loadHTML('<?xml encoding="UTF-8"><div id="announcement-content">' . $html . '</div>',
        LIBXML_HTML_NOIMPLIED | LIBXML_HTML_NODEFDTD);
    libxml_clear_errors();
    libxml_use_internal_errors($previousErrors);
    $root = $document->getElementById('announcement-content');
    if (!$root) {
        return '';
    }

    $allowedStyles = ['text-align' => ['left', 'right', 'center', 'justify'], 'max-width' => [], 'height' => []];
    $sanitizeNode = static function (DOMNode $node) use (&$sanitizeNode, $allowedStyles): void {
        if (!$node instanceof DOMElement) {
            return;
        }
        foreach (iterator_to_array($node->childNodes) as $child) {
            $sanitizeNode($child);
        }
        foreach (iterator_to_array($node->attributes) as $attribute) {
            $name = strtolower($attribute->name);
            if ($node->tagName === 'a' && $name === 'href') {
                $href = trim($attribute->value);
                $scheme = strtolower((string) parse_url($href, PHP_URL_SCHEME));
                if ($href === '' || !in_array($scheme, ['', 'http', 'https', 'mailto'], true)) {
                    $node->removeAttribute($name);
                }
                continue;
            }
            if ($node->tagName === 'img' && $name === 'src') {
                $source = trim($attribute->value);
                if (strlen($source) > 2800000 || !preg_match('/^data:image\/(?:png|jpeg|gif|webp);base64,[a-z0-9+\/=]+$/i', $source)) {
                    $node->removeAttribute($name);
                }
                continue;
            }
            if ($node->tagName === 'img' && in_array($name, ['alt', 'width', 'height'], true)
                && ($name === 'alt' || preg_match('/^\d{1,4}$/', $attribute->value))) {
                continue;
            }
            if ($name === 'style') {
                $safeDeclarations = [];
                foreach (explode(';', $attribute->value) as $declaration) {
                    $parts = explode(':', $declaration, 2);
                    if (count($parts) !== 2) {
                        continue;
                    }
                    $property = strtolower(trim($parts[0]));
                    $value = strtolower(trim($parts[1]));
                    if ($property === 'text-align' && in_array($value, $allowedStyles[$property], true)) {
                        $safeDeclarations[] = $property . ':' . $value;
                    } elseif (in_array($node->tagName, ['span', 'p', 'div', 'h1', 'h2', 'h3'], true)
                        && $property === 'font-family'
                        && preg_match('/^(?:arial|calibri|georgia|tahoma|times new roman|verdana)$/', $value)) {
                        $safeDeclarations[] = $property . ':' . $value;
                    } elseif (in_array($node->tagName, ['span', 'p', 'div', 'h1', 'h2', 'h3'], true)
                        && $property === 'font-size'
                        && preg_match('/^(?:xx-small|x-small|small|medium|large|x-large|xx-large|(?:[8-9]|1[0-9]|2[0-4]|3[0-6])(?:px|pt))$/', $value)) {
                        $safeDeclarations[] = $property . ':' . $value;
                    } elseif (in_array($property, ['color', 'background-color'], true)
                        && in_array($node->tagName, ['span', 'p', 'div', 'h1', 'h2', 'h3', 'th', 'td'], true)
                        && preg_match('/^(?:#[0-9a-f]{6}|rgb\(\s*(?:[0-9]|[1-9][0-9]|1[0-9]{2}|2[0-4][0-9]|25[0-5])\s*,\s*(?:[0-9]|[1-9][0-9]|1[0-9]{2}|2[0-4][0-9]|25[0-5])\s*,\s*(?:[0-9]|[1-9][0-9]|1[0-9]{2}|2[0-4][0-9]|25[0-5])\s*\))$/', $value)) {
                        $safeDeclarations[] = $property . ':' . $value;
                    } elseif (in_array($node->tagName, ['table', 'th', 'td'], true)
                        && $property === 'border'
                        && preg_match('/^(?:0|[1-3]px solid #[0-9a-f]{6})$/', $value)) {
                        $safeDeclarations[] = $property . ':' . $value;
                    } elseif ($node->tagName === 'table' && $property === 'border-collapse' && $value === 'collapse') {
                        $safeDeclarations[] = $property . ':' . $value;
                    } elseif ($node->tagName === 'table' && $property === 'width' && $value === '100%') {
                        $safeDeclarations[] = $property . ':' . $value;
                    } elseif (in_array($node->tagName, ['th', 'td'], true) && $property === 'padding'
                        && preg_match('/^(?:[0-9]|1[0-6])px$/', $value)) {
                        $safeDeclarations[] = $property . ':' . $value;
                    } elseif (in_array($node->tagName, ['th', 'td'], true) && $property === 'vertical-align'
                        && in_array($value, ['top', 'middle', 'bottom'], true)) {
                        $safeDeclarations[] = $property . ':' . $value;
                    } elseif ($node->tagName === 'img' && $property === 'max-width'
                        && preg_match('/^(?:100%|\d{1,4}px)$/', $value)) {
                        $safeDeclarations[] = $property . ':' . $value;
                    } elseif ($node->tagName === 'img' && $property === 'height'
                        && preg_match('/^(?:auto|\d{1,4}px)$/', $value)) {
                        $safeDeclarations[] = $property . ':' . $value;
                    } elseif ($node->tagName === 'img' && $property === 'width'
                        && preg_match('/^(?:[4-9][0-9]|[1-9][0-9]{2}|1[01][0-9]{2}|1200)px$/', $value)) {
                        $safeDeclarations[] = $property . ':' . $value;
                    } elseif ($node->tagName === 'img' && $property === 'float' && in_array($value, ['none', 'left', 'right'], true)) {
                        $safeDeclarations[] = $property . ':' . $value;
                    } elseif ($node->tagName === 'img' && $property === 'position' && in_array($value, ['absolute', 'relative'], true)) {
                        $safeDeclarations[] = $property . ':' . $value;
                    } elseif ($node->tagName === 'img' && in_array($property, ['top', 'left'], true)
                        && preg_match('/^-?(?:0|[1-9][0-9]{0,3})px$/', $value)) {
                        $safeDeclarations[] = $property . ':' . $value;
                    } elseif ($node->tagName === 'img' && $property === 'z-index' && in_array($value, ['-1', '2'], true)) {
                        $safeDeclarations[] = $property . ':' . $value;
                    } elseif ($node->tagName === 'img' && $property === 'display' && $value === 'block') {
                        $safeDeclarations[] = $property . ':' . $value;
                    } elseif ($node->tagName === 'img' && $property === 'margin'
                        && in_array($value, ['0 16px 12px 0', '0 0 12px 16px', '12px auto'], true)) {
                        $safeDeclarations[] = $property . ':' . $value;
                    }
                }
                if ($safeDeclarations === []) {
                    $node->removeAttribute($name);
                } else {
                    $node->setAttribute('style', implode(';', $safeDeclarations));
                }
                continue;
            }
            $node->removeAttribute($name);
        }
        if ($node->tagName === 'img' && !$node->hasAttribute('src')) {
            $node->parentNode?->removeChild($node);
        }
    };

    foreach (iterator_to_array($root->childNodes) as $child) {
        $sanitizeNode($child);
    }
    $content = '';
    foreach ($root->childNodes as $child) {
        $content .= $document->saveHTML($child);
    }

    return $content;
}



function dispatchKioskHris(string $method): never
{
    try {
        [$user, $db] = kioskAuthenticatedAccount();
        $access = kioskHrisScope($db, $user);
        if ($access['personal'] === [] && $access['dependents'] === []) {
            respond(['message' => 'HRIS approval access is required.'], 403);
        }
        $data = $method === 'POST' ? kioskApplicationBody() : $_GET;
        $input = kioskApplicationInput($data, ['section' => 'required|string|in:personal,dependents']);
        $section = $input['section'];
        $employees = $access[$section];
        if ($employees === []) {
            respond(['message' => 'You do not have access to this HRIS request type.'], 403);
        }
        if ($method === 'GET' && !isset($data['request'])) {
            $status = kioskApplicationInput($data, ['status' => 'nullable|string|in:P,A,D'])['status'] ?? 'P';
            respond(['rows' => kioskHrisQueue($db, $user['identityId'], $section, $status, $employees)]);
        }
        $input = kioskApplicationInput($data, ['employee' => 'required|string|max:20', 'request' => 'required|integer']);
        $id = $input['employee'];
        $number = (int) $input['request'];
        if ($id === $user['identityId'] || $number < 1 || ($employees !== null && !in_array($id, $employees, true))) {
            respond(['message' => 'Request not found.'], 404);
        }
        if ($method === 'GET') {
            $review = kioskHrisReview($db, $section, $id, $number);
            unset($review['code'], $review['line']);
            respond($review);
        }
        kioskRequireCsrf();
        $decision = kioskApplicationInput($data, ['decision' => 'required|string|in:A,D',
            'version' => 'required|string|max:64']);
        $db->beginTransaction();
        try {
            $lock = $db->prepare('SELECT identityId FROM identity WHERE identityId = ? FOR UPDATE');
            $lock->execute([$id]);
            $lock->closeCursor();
            $review = kioskHrisReview($db, $section, $id, $number);
            if ($review['status'] !== 'P' || !hash_equals($review['version'], $decision['version'])) {
                throw new DomainException('The request changed. Reopen it before making a decision.');
            }
            kioskHrisApplyDecision($db, $section, $id, $number, $decision['decision'], $user['identityId'], $review);
            $db->commit();
        } catch (Throwable $error) {
            $db->rollBack();
            throw $error;
        }
        respond(['success' => true]);
    } catch (DomainException $error) {
        respond(['message' => $error->getMessage()], 409);
    } catch (Throwable $error) {
        error_log('Kiosk HRIS request failed: ' . $error->getCode());
        respond(['message' => 'The HRIS request could not be completed.'], 503);
    }
}



function dispatchKioskAppraisal(string $method, bool $reviewer): never
{
    try {
        [$user, $db] = kioskAuthenticatedAccount();
        $id = $user['identityId'];
        $data = $method === 'POST' ? kioskApplicationBody() : $_GET;
        if ($method === 'GET' && $reviewer && !isset($data['appraisal'])) {
            respond(['rows' => array_values(kioskAppraisalAssigned($db, $id))]);
        }
        $number = $data['appraisal'] ?? '';
        if ((!is_string($number) && !is_int($number)) || !preg_match('/\A[1-9][0-9]{0,17}\z/', (string) $number)) {
            respond(['message' => 'Select a valid appraisal.'], 422);
        }
        $number = (string) $number;
        if ($method === 'GET') {
            $form = kioskAppraisalForm($db, $id, $number, $reviewer);
            if ($form === null) {
                respond(['message' => 'Appraisal not found.'], 404);
            }
            respond($form);
        }

        kioskRequireCsrf();
        if ($reviewer) {
            kioskSubmitAppraisalReview($db, $id, $number, $data);
        } else {
            if (($data['confirmed'] ?? null) !== true) {
                respond(['message' => 'Confirm that you reviewed your appraisal.'], 422);
            }
            $signed = $db->prepare("UPDATE appraisalform SET afSignedByEmployee = ?, afSignedByEmployeeDate = NOW()
                WHERE afAppNo = ? AND afID = ? AND afStatus IN ('P', 'A')
                  AND COALESCE(afEvaluatedBy, '') <> '' AND COALESCE(afSignedByEmployee, '') = ''");
            $signed->execute([$id, $number, $id]);
            if ($signed->rowCount() !== 1) {
                throw new DomainException('This appraisal cannot be signed or was already signed.');
            }
        }
        respond(['success' => true]);
    } catch (DomainException $error) {
        respond(['message' => $error->getMessage()], 409);
    } catch (Throwable $error) {
        error_log('Kiosk appraisal failed: ' . $error->getCode());
        respond(['message' => 'The appraisal request could not be completed.'], 503);
    }
}




function dispatchKioskHrClearance(): never
{
    try {
        [$user, $db] = kioskAuthenticatedAccount();
        if (!kioskScopedReviewer($user, 'KIOSK_HR_CLEARANCE_REVIEWERS')) {
            respond(['message' => 'HR clearance access is required.'], 403);
        }
        $queue = kioskHrClearanceQueue($db);
        if (!isset($_GET['clearance'])) {
            respond(['rows' => $queue]);
        }
        $input = kioskApplicationInput($_GET, ['clearance' => 'required|string|max:30']);
        foreach ($queue as $row) {
            if ((string) $row['cfAppNo'] !== $input['clearance']) {
                continue;
            }
            $query = $db->prepare('SELECT d.departmentName, c.cfApproverName, c.cfStatus, c.cfApprovedDateTime,
                    c.cfRemarks, c.cfClearanceItems FROM clearanceform c
                LEFT JOIN department d ON d.departmentCode = c.cfDeptCode WHERE c.cfID = ? AND c.cfAppNo = ?');
            $query->execute([$row['cfID'], $row['cfAppNo']]);
            respond(['rows' => $query->fetchAll()]);
        }
        respond(['message' => 'Clearance record not found.'], 404);
    } catch (Throwable $error) {
        error_log('Kiosk HR clearance failed: ' . $error->getCode());
        respond(['message' => 'HR clearance is unavailable.'], 503);
    }
}

function dispatchKioskRbpLaunch(): never
{
    try {
        [$user] = kioskAuthenticatedAccount();
        kioskRequireCsrf();
        if (!kioskRbpLaunchEnabled($user['database'])) {
            respond(['message' => 'Recruitment is unavailable for this company.'], 403);
        }
        $expires = time() + 60;
        $handoff = kioskRbpHandoff($user['identityId'], $user['database'], $expires, kioskConfig('RBP_KIOSK_SECRET'));
        setcookie('rbp_kiosk_handoff', $handoff, ['expires' => $expires, 'path' => '/rbp/',
            'secure' => !empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off', 'httponly' => true, 'samesite' => 'Lax']);
        respond(['url' => '/rbp/']);
    } catch (Throwable $error) {
        error_log('Kiosk RBP launch failed: ' . $error->getCode());
        respond(['message' => 'Recruitment could not be opened.'], 503);
    }
}





function kioskHrdStorage(): ?string
{
    $configured = kioskConfig('KIOSK_HRD_STORAGE');
    $isDefault = $configured === '';
    $path = $isDefault ? dirname(__DIR__) . DIRECTORY_SEPARATOR . 'storage' . DIRECTORY_SEPARATOR . 'hrd-certificates'
        : $configured;
    if (!is_dir($path) && !@mkdir($path, 0700, true) && !is_dir($path)) {
        return null;
    }
    $path = realpath($path);
    if ($path === false || !is_dir($path)) {
        return null;
    }
    $normalized = static fn (string $value): string => strtolower(rtrim(str_replace(chr(92), '/', $value), '/')) . '/';
    $root = realpath($_SERVER['DOCUMENT_ROOT'] ?? dirname(__DIR__));
    if ($root === false) {
        return null;
    }

    $insideDocumentRoot = str_starts_with($normalized($path), $normalized($root));
    if ($insideDocumentRoot) {
        $privateDefault = realpath(dirname(__DIR__) . DIRECTORY_SEPARATOR . 'storage'
            . DIRECTORY_SEPARATOR . 'hrd-certificates');
        $denyFile = dirname(__DIR__) . DIRECTORY_SEPARATOR . 'storage' . DIRECTORY_SEPARATOR . '.htaccess';
        if (!$isDefault || $privateDefault === false || $normalized($path) !== $normalized($privateDefault)
            || !is_file($denyFile)) {
            return null;
        }
    } elseif (str_starts_with($normalized($path), $normalized(dirname(__DIR__)))) {
        return null;
    }

    return $path;
}

function kioskHrdAttachment(string $directory, string $database, string $appraisal): string
{
    return $directory . DIRECTORY_SEPARATOR . hash('sha256', $database . ':hrd:' . $appraisal) . '.pdf';
}

function kioskHrdUpload(array $user, string $number, ?array $upload): ?array
{
    $directory = kioskHrdStorage();
    if ($directory === null) {
        respond(['message' => 'Private certificate storage is unavailable. Configure HRD storage before approving.'], 503);
    }
    $path = kioskHrdAttachment($directory, $user['database'], $number);
    if ($upload === null) {
        if (is_file($path) && !is_link($path)) {
            return null;
        }
        respond(['message' => 'Attach the certificate PDF before approving.'], 422);
    }
    if (($upload['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK || !is_string($upload['tmp_name'] ?? null)
        || !is_uploaded_file($upload['tmp_name']) || (int) $upload['size'] > 5 * 1024 * 1024
        || (new finfo(FILEINFO_MIME_TYPE))->file($upload['tmp_name']) !== 'application/pdf') {
        respond(['message' => 'Upload a PDF of 5 MB or less.'], 422);
    }

    $temporary = tempnam($directory, '.hrd-certificate-');
    if ($temporary === false || !move_uploaded_file($upload['tmp_name'], $temporary)) {
        if (is_string($temporary) && is_file($temporary)) {
            unlink($temporary);
        }
        respond(['message' => 'The certificate PDF could not be saved.'], 503);
    }

    $backup = null;
    if (is_file($path)) {
        if (is_link($path)) {
            unlink($temporary);
            respond(['message' => 'The existing certificate file is invalid.'], 409);
        }
        $backup = $directory . DIRECTORY_SEPARATOR . '.hrd-backup-' . bin2hex(random_bytes(12));
        if (!rename($path, $backup)) {
            unlink($temporary);
            respond(['message' => 'The existing certificate could not be replaced.'], 503);
        }
    }
    if (!rename($temporary, $path)) {
        unlink($temporary);
        if ($backup !== null) {
            rename($backup, $path);
        }
        respond(['message' => 'The certificate PDF could not be saved.'], 503);
    }

    return ['path' => $path, 'backup' => $backup];
}

function kioskRollbackHrdUpload(array $upload): void
{
    $path = $upload['path'] ?? null;
    $backup = $upload['backup'] ?? null;
    if (is_string($path) && is_file($path) && !is_link($path)) {
        unlink($path);
    }
    if (is_string($backup) && is_file($backup) && !is_link($backup)) {
        rename($backup, (string) $path);
    }
}

function kioskCommitHrdUpload(array $upload): void
{
    $backup = $upload['backup'] ?? null;
    if (is_string($backup) && is_file($backup) && !is_link($backup)) {
        unlink($backup);
    }
}

function dispatchKioskHrdAttachment(): never
{
    try {
        [$user, $db] = kioskAuthenticatedAccount();
        $data = kioskApplicationInput($_GET, ['number' => 'required|integer']);
        $number = (string) $data['number'];
        $query = $db->prepare("SELECT 1 FROM hrdcertificate WHERE appNo = ? AND identityID = ? AND status = 'A'");
        $query->execute([$number, $user['identityId']]);
        $directory = kioskHrdStorage();
        if (!$query->fetchColumn() || $directory === null) {
            respond(['message' => 'An approved certificate PDF is unavailable.'], 404);
        }
        $path = kioskHrdAttachment($directory, $user['database'], $number);
        $file = is_file($path) && !is_link($path) ? fopen($path, 'rb') : false;
        if ($file === false) {
            respond(['message' => 'An approved certificate PDF is unavailable.'], 404);
        }
        header('Content-Type: application/pdf');
        header('Content-Disposition: attachment; filename="HRD-certificate.pdf"');
        header('Cache-Control: no-store');
        header('X-Content-Type-Options: nosniff');
        fpassthru($file);
        fclose($file);
        exit;
    } catch (Throwable $error) {
        error_log('Kiosk certificate download failed: ' . $error->getCode());
        respond(['message' => 'The certificate download is unavailable.'], 503);
    }
}



