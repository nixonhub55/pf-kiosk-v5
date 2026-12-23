<?php

declare(strict_types=1);

function authProcedure(PDO $db, string $procedure, array $args): array
{
    $marks = str_repeat('?, ', count($args));
    $db->exec('SET @num = NULL, @msg = NULL');
    $statement = $db->prepare("CALL $procedure({$marks}@num, @msg)");
    $statement->execute($args);
    $rows = $statement->fetchAll();
    $statement->closeCursor();
    if ((string) $db->query('SELECT @num')->fetchColumn() !== '0') {
        throw new RuntimeException('Authentication procedure failed.');
    }
    return $rows;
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
    $_SESSION = ['csrf' => $_SESSION['csrf']];
    session_regenerate_id(true);
    $registry = kioskDatabase()->prepare('SELECT 1 FROM v_kiosk_database_host host
        JOIN db_profile profile ON profile.db_name = host.name WHERE host.hostName = ? AND profile.db_name = ? LIMIT 1');
    $registry->execute([kioskConfig('DB_OWNER'), $database]);
    if (!$registry->fetchColumn()) {
        respond(['success' => false, 'message' => 'Invalid username or password.'], 401);
    }

    $db = kioskDatabase($database);
    $settings = $db->query('SELECT enableCaptcha, passwordChangeInitLogon, logAttempts, lockedOutDuration,
        lockedOutRecoveryType FROM companysetting LIMIT 1')->fetch();
    if (!$settings || !array_key_exists('enableCaptcha', $settings) || (int) $settings['enableCaptcha'] !== 0) {
        respond(['success' => false, 'message' => 'This database requires CAPTCHA. Use the existing kiosk to sign in.'], 409);
    }
    $statement = $db->prepare('SELECT username, password, identityid, pStatus, access_locked, usertype FROM users
        WHERE username = ? LIMIT 2');
    $statement->execute([$username]);
    $accounts = $statement->fetchAll();
    $account = count($accounts) === 1 ? $accounts[0] : null;
    if (!$account || $account['usertype'] !== 'user' || $account['pStatus'] === 'T') {
        respond(['success' => false, 'message' => 'Invalid username or password.'], 401);
    }

    $username = (string) $account['username'];
    $ip = $_SERVER['REMOTE_ADDR'] ?? '';
    $previous = authProcedure($db, 'sp_portal_get_failed_login', [4, $username, '', '', 0, $ip, 0])[0] ?? [];
    $attempt = (int) (authProcedure($db, 'sp_portal_get_failed_login', [2, $username, '', '', 0, '', 0])[0]['attempts'] ?? 0);
    $limit = max(1, (int) ($settings['logAttempts'] ?: 6));
    // Keep existing lockouts in force until their recovery is handled by the legacy flow.
    if ((int) $account['access_locked'] !== 0 || max((int) ($previous['logAttempts'] ?? 0), $attempt) >= $limit) {
        respond(['success' => false, 'message' => 'Your account is locked. Contact your administrator.'], 429);
    }
    $encrypted = openssl_encrypt($password, 'AES-256-CBC', hash('sha256', $username), 0,
        substr(hash('sha256', 'p@yf@ct0rt34m2018'), 0, 16));
    if ($encrypted === false || !hash_equals((string) $account['password'], base64_encode($encrypted))) {
        authProcedure($db, 'sp_portal_get_failed_login', [1, $username, '', $database, $attempt + 1, $ip, 0]);
        respond(['success' => false, 'message' => 'Invalid username or password.'], 401);
    }
    $log = authProcedure($db, 'sp_portal_get_user_password_logs', [1, $username, ''])[0] ?? [];
    $created = strtotime((string) ($log['dateCreated'] ?? ''));
    if (!$created || $created < time() - 90 * 86400 ||
        ($account['pStatus'] === 'D' && (int) $settings['passwordChangeInitLogon'] === 1)) {
        respond(['success' => false, 'message' => 'Change your password in the existing kiosk before signing in here.'], 409);
    }
    $identity = $db->prepare('SELECT identityId, firstName, lastName, emailAddress FROM identity WHERE identityId = ? LIMIT 1');
    $identity->execute([$account['identityid']]);
    $employee = $identity->fetch();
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
    authProcedure($db, 'sp_portal_get_failed_login', [5, $user['username'], '', '', 0, $_SERVER['REMOTE_ADDR'] ?? '', 0]);
    session_regenerate_id(true);
    $_SESSION = ['csrf' => $_SESSION['csrf'], 'user' => $user + ['authenticated' => true, 'expiresAt' => time() + 14400]];
    respond(['success' => true, 'isloggedIn' => true, 'username' => $user['username'], 'database' => $user['database'],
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
