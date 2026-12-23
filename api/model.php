<?php

declare(strict_types=1);

function kioskAuthDatabases(): array
{
    if (kioskConfig('DB_OWNER') === '') {
        throw new RuntimeException('Database owner is not configured.');
    }
    $statement = kioskDatabase()->prepare('SELECT profile.db_name, profile.db_description, host.hostName
        FROM v_kiosk_database_host host
        LEFT JOIN db_profile profile ON host.name = profile.db_name
        WHERE host.hostName = ?');
    $statement->execute([kioskConfig('DB_OWNER')]);
    return $statement->fetchAll();
}

function authProcedure(PDO $db, string $procedure, array $args): array
{
    $result = kioskProcedureResult($db, $procedure, $args);
    if ($result['num'] !== 0) {
        throw new RuntimeException('Authentication procedure failed.');
    }
    return $result['rows'];
}

function kioskProcedureResult(PDO $db, string $procedure, array $args): array
{
    $marks = str_repeat('?, ', count($args));
    $db->exec('SET @num = NULL, @msg = NULL');
    $statement = $db->prepare("CALL $procedure({$marks}@num, @msg)");
    $statement->execute($args);
    $rows = $statement->fetchAll();
    $statement->closeCursor();
    $output = $db->query('SELECT @num AS num, @msg AS msg')->fetch();
    return ['rows' => $rows, 'num' => (int) ($output['num'] ?? 1), 'msg' => (string) ($output['msg'] ?? '')];
}

function kioskLoginDatabaseAllowed(string $database): bool
{
    $registry = kioskDatabase()->prepare('SELECT 1 FROM v_kiosk_database_host host
        JOIN db_profile profile ON profile.db_name = host.name WHERE host.hostName = ? AND profile.db_name = ? LIMIT 1');
    $registry->execute([kioskConfig('DB_OWNER'), $database]);
    return (bool) $registry->fetchColumn();
}

function kioskLoginSettings(PDO $db): array|false
{
    return $db->query('SELECT enableCaptcha, logAttempts, lockedOutDuration,
        lockedOutRecoveryType FROM companysetting LIMIT 1')->fetch();
}

function kioskPasswordExpired(PDO $db, string $username, string $verifiedPassword): bool
{
    $history = authProcedure($db, 'sp_portal_get_user_password_logs', [0, $username, $verifiedPassword]);
    if ((int) ($history[0]['passwordCount'] ?? 0) === 0) {
        authProcedure($db, 'sp_portal_insert_user_password_logs', [0, $username, $verifiedPassword]);
    }

    $latest = authProcedure($db, 'sp_portal_get_user_password_logs', [1, $username, '']);
    if ($latest === [] || !array_key_exists('dateCreated', $latest[0])) {
        return true;
    }

    $timezone = new DateTimeZone(kioskConfig('APP_TIMEZONE', 'UTC'));
    // Laravel treats a returned row with a null timestamp as the current time.
    $created = new DateTimeImmutable((string) $latest[0]['dateCreated'], $timezone);
    return $created->diff(new DateTimeImmutable('now', $timezone))->days >= 90;
}

function kioskRequiresInitialPasswordChange(PDO $db): bool
{
    $settings = authProcedure($db, 'sp_portal_get_security_settings', [4]);
    $required = $settings[0]['passwordChangeInitLogon'] ?? null;
    if (!in_array((string) $required, ['0', '1'], true)) {
        throw new RuntimeException('Initial password policy unavailable.');
    }

    return (int) $required === 1;
}

function kioskLoginAccount(PDO $db, string $username): ?array
{
    $statement = $db->prepare('SELECT username, password, identityid, pStatus, access_locked, usertype FROM users
        WHERE username = ? LIMIT 2');
    $statement->execute([$username]);
    $accounts = $statement->fetchAll();
    return count($accounts) === 1 ? $accounts[0] : null;
}

function kioskEmployeeIdentity(PDO $db, string|int $identityId): array|false
{
    $identity = $db->prepare('SELECT identityId, firstName, lastName, emailAddress FROM identity WHERE identityId = ? LIMIT 1');
    $identity->execute([$identityId]);
    return $identity->fetch();
}

function kioskActiveAccount(PDO $db, array $user): array|false
{
    $lookup = $db->prepare('SELECT username, COALESCE(access_locked, 0) AS lockedOut, pStatus
        FROM users WHERE username = ? AND identityid = ? AND usertype = ? LIMIT 1');
    $lookup->execute([$user['username'], $user['identityId'], 'user']);
    return $lookup->fetch();
}

function kioskPayrollReport(PDO $db, string $route, string $identityId, string $from, string $to): array
{
    $procedure = match ($route) {
        'reports/payslip-record' => 'sp_rpt_get_payslip_record',
        'reports/13th-month-pay' => 'sp_rpt_get_employee_nthmonth',
    };
    $db->exec('SET @num = NULL, @msg = NULL');
    $statement = $db->prepare("CALL $procedure(?, ?, ?, ?, @num, @msg)");
    $statement->execute([0, $identityId, $from, $to]);
    $rows = $statement->fetchAll();
    $statement->closeCursor();
    $output = $db->query('SELECT @num AS num, @msg AS msg')->fetch();

    return ['rows' => $rows, 'num' => (int) $output['num'], 'msg' => $output['msg']];
}

function kioskApprover(PDO $db, string $username): bool
{
    return (int) (dashboardProcedure($db, 'sp_get_user_details', [0, $username])[0]['if_approver'] ?? 0) === 1;
}

function kioskMenus(PDO $db, array $user): array
{
    $identityId = (string) $user['identityId'];
    $username = (string) $user['username'];
    $applications = authProcedure($db, 'sp_approver_get_priviledge', [0, $identityId]);
    $approvals = authProcedure($db, 'sp_get_user_approval_menu', [0, $username]);
    $fields = ['timeEntry', 'overtime', 'leave', 'offsetTime', 'timeAdjustment', 'officialBusiness',
        'scheduleChange', 'hrdCert', 'authorityToDeduct'];
    $menus = ['applications' => ['show' => true], 'forApproval' => ['show' => kioskApprover($db, $username)]];
    foreach ($fields as $field) {
        $menus['applications'][$field] = ['show' => kioskMenuGranted($applications, $field)];
        if ($field !== 'authorityToDeduct') {
            $granted = kioskMenuGranted($approvals, $field === 'hrdCert' ? 'hrdcertificate' : $field);
            $menus['forApproval'][$field] = ['show' => $granted];
            $menus['forApproval']['show'] = $menus['forApproval']['show'] || $granted;
        }
    }
    $hris = kioskHrisScope($db, $user);
    $menus['forApproval']['hris'] = ['show' => $hris['personal'] !== [] || $hris['dependents'] !== []];
    $menus['forApproval']['hrClearance'] = ['show' => kioskScopedReviewer($user, 'KIOSK_HR_CLEARANCE_REVIEWERS')];
    $menus['Resources']['Recruitment'] = ['show' => kioskRbpLaunchEnabled($user['database'])];
    $menus['forApproval']['appraisals'] = ['show' => $menus['forApproval']['show']
        || dashboardProcedure($db, 'sp_portal_appraisal_get', [2, $identityId, '']) !== []];
    $menus['forApproval']['show'] = $menus['forApproval']['show'] || $menus['forApproval']['hris']['show']
        || $menus['forApproval']['appraisals']['show'] || $menus['forApproval']['hrClearance']['show'];
    return $menus;
}

function kioskMenuGranted(array $rows, string $field): bool
{
    foreach ($rows as $row) {
        if ((int) ($row[$field] ?? 0) === 1) {
            return true;
        }
    }
    return false;
}

function dashboardProcedure(PDO $db, string $procedure, array $params): array
{
    try {
        return authProcedure($db, $procedure, $params);
    } catch (Throwable $error) {
        error_log('Kiosk dashboard procedure ' . $procedure . ' failed: ' . $error->getCode());
        return [];
    }
}

function kioskDashboardSettings(PDO $db, string $identityId): array
{
    $rows = dashboardProcedure($db, 'sp_user_dashboard_settings', [0, $identityId, '[]']);
    if ($rows === []) {
        return [];
    }

    $query = $db->prepare("SELECT titleName, visibility FROM user_dashboard_settings
        WHERE identityId = ? AND headerName = 'Application' AND titleName IN ('Offset', 'TimeEntry', 'ScheduleChange')");
    $query->execute([$identityId]);
    $preferences = $query->fetchAll(PDO::FETCH_KEY_PAIR);
    foreach ($rows as &$row) {
        if ($row['headerName'] === 'Application' && array_key_exists($row['titleName'], $preferences)) {
            $row['visibility'] = $preferences[$row['titleName']];
        }
    }
    return $rows;
}

function kioskDashboardEnabled(array $settings, bool $approver, string $name, ?string $title = null, bool $default = false): bool
{
    if (!$approver && in_array($name, ['ForApproval', 'ApplicationMonitoringperCut-Off',
        'TotalEmployeeAppReceivedPerCutOff', 'EmployeeBiometricsLogs', 'EmployeeSchedule'], true)) {
        return false;
    }
    $present = false;
    foreach ($settings as $row) {
        $present = $present || $row['rowName'] === $name;
        $matches = $title === null ? $row['rowName'] === $name
            : $row['headerName'] === $name && $row['titleName'] === $title;
        if ($matches) {
            return (int) $row['visibility'] === 1;
        }
    }
    return $present && $default;
}

const KIOSK_DASHBOARD_CARDS = [
    'overtime' => ['Overtime', 0, 'otForms'],
    'leave' => ['Leave', 1, 'laForms'],
    'offset' => ['Offset', 4, 'osForms'],
    'time-adjustment' => ['Time Adjustment', 2, 'taForms'],
    'official-business' => ['Official Business', 3, 'obForms'],
    'time-entry' => ['Time Entry', 5, 'teForms'],
    'schedule-change' => ['Schedule Change', 6, 'scForms'],
    'hrd-certificate' => ['HRD Certificate', 7, 'hrdForms'],
];

function kioskApplicationInfo(PDO $db, array $params): array
{
    static $counts = [];
    $database = (string) $db->query('SELECT DATABASE()')->fetchColumn();
    if (!isset($counts[$database])) {
        $counts[$database] = (int) $db->query("SELECT COUNT(*) FROM information_schema.PARAMETERS
            WHERE SPECIFIC_SCHEMA = DATABASE() AND SPECIFIC_NAME = 'sp_application_info' AND PARAMETER_MODE = 'IN'")->fetchColumn();
    }
    if ($counts[$database] > count($params)) {
        $params[] = '{}';
    }
    return dashboardProcedure($db, 'sp_application_info', $params);
}

function kioskDashboardCards(PDO $db, array $user, bool $approver, array $settings): array
{
    $identityId = (string) $user['identityId'];
    $rights = $approver ? authProcedure($db, 'sp_get_user_approval_menu', [0, $user['username']]) : [];
    $permissions = array_column(KIOSK_APPLICATION_TYPES, 0, 1);
    $applications = [];
    $approvals = [];
    foreach (KIOSK_DASHBOARD_CARDS as $key => [$title, $mode]) {
        $showApplication = kioskDashboardEnabled($settings, $approver, 'Application', $title, true);
        $showApproval = kioskDashboardEnabled($settings, $approver, 'ForApproval', $title, true)
            && kioskMenuGranted($rights, $permissions[$mode] === 'hrdCert' ? 'hrdcertificate' : $permissions[$mode]);
        if (!$showApplication && !$showApproval) {
            continue;
        }

        // sp_application_info keeps connection state between application types.
        $cardDb = kioskDatabase((string) $user['database']);
        if ($showApplication) {
            $applications[] = ['key' => $key, 'count' => count(kioskApplicationInfo($cardDb, [0, $mode, 0, $identityId, 'P', '1991-01-01', '']))];
        }
        if ($showApproval) {
            $approvals[] = ['key' => $key, 'count' => count(kioskApplicationInfo($cardDb, [1, $mode, 0, $identityId, 'F', '1991-01-01', '']))];
        }
    }
    return compact('approver', 'applications', 'approvals');
}

function kioskDashboardMonitoring(PDO $db, string $identityId, bool $approver, array $settings): array
{
    $monitoring = [];
    foreach (array_slice(KIOSK_DASHBOARD_CARDS, 0, 7, true) as $key => [$title, $mode]) {
        if (kioskDashboardEnabled($settings, $approver, 'ApplicationMonitoringperCut-Off', $title, true)) {
            $row = dashboardProcedure($db, 'sp_portal_get_all_approvals', [$mode, $identityId])[0] ?? [];
            $monitoring[] = ['key' => $key, 'approve' => (int) ($row['approve'] ?? 0),
                'decline' => (int) ($row['decline'] ?? 0), 'pending' => (int) ($row['pending'] ?? 0),
                'cancel' => (int) ($row['cancel'] ?? 0)];
        }
    }
    $totals = null;
    if (kioskDashboardEnabled($settings, $approver, 'TotalEmployeeAppReceivedPerCutOff')) {
        $row = dashboardProcedure($db, 'sp_portal_get_all_approvals_count', [1, $identityId])[0] ?? [];
        $totals = [];
        foreach (KIOSK_DASHBOARD_CARDS as $key => [, , $field]) {
            $totals[] = ['key' => $key, 'count' => (int) ($row[$field] ?? 0)];
        }
    }
    return compact('approver', 'monitoring', 'totals');
}

function kioskDashboardCalendar(PDO $db, string $identityId): array
{
    return dashboardProcedure($db, 'sp_load_calendar_sched_advanced',
        [0, $identityId, date('Y-m-d'), date('Y-m-d')]);
}

function kioskDashboardDtr(PDO $db, string $identityId, string $periodId): array
{
    $periods = dashboardProcedure($db, 'sp_portal_get_posted_dtr_dates', [0, $identityId]);
    $periodId = $periodId !== '' ? $periodId : (string) ($periods[0]['payrollPeriod'] ?? '');
    $rows = $periodId === '' ? [] : dashboardProcedure($db, 'sp_portal_dtr_vew_per_cutoff_process', [$periodId, $identityId]);
    $periods = array_map(static fn (array $row): array => ['value' => $row['payrollPeriod'], 'label' => $row['date_range']], $periods);
    return compact('periods', 'periodId', 'rows');
}

function kioskDashboardBiometrics(PDO $db, string $identityId): array
{
    dashboardProcedure($db, 'sp_portal_get_dtr_logs', [0, $identityId]);
    dashboardProcedure($db, 'sp_portal_process_dtr_logs', [0, $identityId]);
    $rows = dashboardProcedure($db, 'sp_portal_get_dtr_logs', [1, $identityId]);
    $onlineDtrEnabled = (int) $db->query('SELECT enableOnlineDtr FROM companysetting LIMIT 1')->fetchColumn() === 1;
    $dtrTypes = $onlineDtrEnabled ? array_map(static fn (array $row): array => [
        'value' => base64_encode((string) kioskEncrypt((string) $row['val'], $identityId)), 'label' => $row['txt'],
    ], dashboardProcedure($db, 'sp_dropdown_fill', [6, 0])) : [];
    return compact('rows', 'onlineDtrEnabled', 'dtrTypes');
}

function kioskDashboardYearToDate(PDO $db, string $identityId, string $year): array
{
    $years = array_map('strval', array_column(dashboardProcedure($db, 'sp_emp_ytd_tax_years', [0]), 'taxYear'));
    $year = $year !== '' ? $year : ($years[0] ?? '');
    $summary = $year === '' ? null : (dashboardProcedure($db, 'sp_emp_ytd_get_summary', [0, $identityId, $year])[0] ?? null);
    $details = $year === '' ? [] : dashboardProcedure($db, 'sp_emp_ytd_get_details', [0, $identityId, $year]);
    return compact('years', 'year', 'details', 'summary');
}

const KIOSK_APPLICATION_TYPES = [
    'overtime' => ['overtime', 0, 'otAppNo', 'Overtime'],
    'leave' => ['leave', 1, 'laAppNo', 'Leave'],
    'time-adjustment' => ['timeAdjustment', 2, 'taAppNo', 'Time Adjustment'],
    'official-business' => ['officialBusiness', 3, 'obAppNo', 'Official Business'],
    'offset' => ['offsetTime', 4, 'osAppNo', 'Offset'],
    'time-entry' => ['timeEntry', 5, 'teAppNo', 'Time Entry'],
    'schedule-change' => ['scheduleChange', 6, 'scAppNo', 'Schedule Change'],
    'hrd-certificate' => ['hrdCert', 7, 'appNo', 'HRD Certificate'],
];

function kioskApplicationProcedure(PDO $db, string $procedure, array $params, array $defaults = []): array
{
    if ($defaults !== []) {
        $count = $db->prepare("SELECT COUNT(*) FROM information_schema.PARAMETERS WHERE SPECIFIC_SCHEMA = DATABASE()
            AND SPECIFIC_NAME = ? AND PARAMETER_MODE = 'IN'");
        $count->execute([$procedure]);
        $params = [...$params, ...array_slice($defaults, 0, max(0, (int) $count->fetchColumn() - count($params)))];
        $count->closeCursor();
    }
    return kioskProcedureResult($db, $procedure, $params);
}

function kioskApplicationList(PDO $db, int $mode, string $field, string $identityId, string $status, string $from = '', string $to = ''): array
{
    $result = kioskApplicationProcedure($db, 'sp_application_info', [0, $mode, 0, $identityId, $status, $from, $to], ['{}']);
    foreach ($result['rows'] as &$row) {
        $row['enc_id'] = base64_encode((string) kioskEncrypt((string) ($row[$field] ?? $row['r_appNo'] ?? ''), $identityId));
        $row['enc_pay'] = base64_encode((string) kioskEncrypt((string) ($row['approverLocked'] ?? ''), $identityId));
    }
    return $result;
}

function kioskOwnApplication(PDO $db, int $mode, string $field, string $identityId, string $token, bool $includeHistory): string
{
    foreach ($includeHistory ? ['P', 'H'] : ['P'] as $status) {
        $result = kioskApplicationList($db, $mode, $field, $identityId, $status);
        foreach ($result['rows'] as $row) {
            $number = (string) ($row[$field] ?? $row['r_appNo'] ?? '');
            if ($number !== '' && hash_equals($row['enc_id'], $token)) {
                return $number;
            }
        }
    }
    return '';
}

function kioskApplicationForm(PDO $db, string $type, int $mode, string $identityId, string|int $id): array
{
    $query = static fn (string $procedure, array $params, array $defaults = []): array =>
        kioskApplicationProcedure($db, $procedure, $params, $defaults);
    $user = $query('sp_get_user_details', [0, $identityId]);
    $selected = static function (string $status = 'P', string $from = '') use ($query, $mode, $id, $identityId): array {
        return $id === 0 ? ['rows' => [], 'num' => 0, 'msg' => '']
            : $query('sp_application_info', [0, $mode, $id, $mode === 2 ? $identityId : 0, $status, $from, ''], ['{}']);
    };
    $locations = static fn (int $mode = 0): array => $query('sp_get_locations', [$mode]);
    $dropdown = static fn (int $mode): array => $query('sp_dropdown_fill', [$mode, 0]);
    $locked = static fn (): array => $query('sp_get_payrollperiod_kiosk', [0, $identityId]);

    $form = match ($type) {
        'time-entry' => ['selected_row' => $selected('F'), 'user_details' => $user, 'kiosklocked' => $locked(),
            'locations' => $locations(), 'in_out' => $dropdown(2)],
        'overtime' => ['overtime' => $selected(), 'ot_types' => $dropdown(0), 'kiosklocked' => $locked(),
            'user_details' => $user, 'locations' => $locations()],
        'time-adjustment' => ['disabled_array' => $query('sp_time_adj_get_disabled_array', [0, $identityId]),
            'in_out' => $dropdown(2), 'locations' => $locations(), 'id' => $id, 'kiosklocked' => $locked(),
            'selected_row' => $selected(), 'user_details' => $user],
        'schedule-change' => ['sched_details' => $selected('P', '1991-01-01'), 'user_details' => $user,
            'schedules' => $query('sp_load_schedules', [0, 'Shifting']), 'id' => $id],
        'official-business' => ['user_details' => $user, 'selected_row' => $selected(),
            'officialbusinesslist' => $query('sp_ob_application_get_officialbusinesslist', [0, $id], ['{}']),
            'kiosklocked' => $locked(), 'in_out' => $dropdown(3), 'id' => $id, 'locations' => $locations(2)],
        'hrd-certificate' => ['app_details' => $selected('H'), 'user_details' => $user, 'id' => $id],
        'leave' => ['holidays' => $query('sp_get_holidaysholiday', [0]), 'item_detail' => $query('sp_get_all_leave', [1, $id, $identityId]),
            'kiosklocked' => $locked(), 'leave_type' => $query('sp_get_user_leave_type', [0, $identityId]),
            'user_details' => $user, 'locations' => $locations(), 'sched_list' => $query('sp_leave_get_request_list', [0, $id], ['{}']),
            'sched_ddl' => $dropdown(1)],
        'offset' => ['app_details' => $selected(), 'kiosklocked' => $locked(), 'identityid' => $user, 'locations' => $locations(1)],
    };

    if ((int) $id > 0) {
        $form['wizard'] = kioskProcedureResult($db, 'sp_get_approval', [0, $mode, $id]);
    }
    return $form;
}

function kioskApplicationAudit(PDO $db, string $username, string $activity, string $status, string $details, float $started): void
{
    try {
        kioskProcedureResult($db, 'sp_userAuditTrails', [1, $username, $activity, $status, $details,
            json_encode(['ip' => $_SERVER['REMOTE_ADDR'] ?? '']),
            json_encode(['url' => '/pf-kiosk-v5/', 'seconds' => microtime(true) - $started])]);
    } catch (Throwable $error) {
        error_log('Kiosk application audit failed: ' . $error->getCode());
    }
}

function kioskCanApply(PDO $db, string $identityId, string $permission): bool
{
    return kioskMenuGranted(authProcedure($db, 'sp_approver_get_priviledge', [0, $identityId]), $permission);
}

function kioskApplicationOption(PDO $db, string $procedure, array $params, string $field, string $value): bool
{
    $result = kioskProcedureResult($db, $procedure, $params);
    return (int) $result['num'] === 0 && in_array($value, array_map('strval', array_column($result['rows'], $field)), true);
}

function kioskApprovalQueue(PDO $db, int $mode, string $numberField, string $identityId): array
{
    $result = kioskApplicationProcedure($db, 'sp_application_info', [1, $mode, 0, $identityId, 'F', '1991-01-01', ''], ['{}']);
    foreach ($result['rows'] as &$row) {
        $row['enc_id'] = base64_encode((string) kioskEncrypt((string) ($row[$numberField] ?? $row['r_appNo'] ?? ''), $identityId));
        $row['enc_pay'] = base64_encode((string) kioskEncrypt((string) ($row['approverLocked'] ?? ''), $identityId));
    }
    return $result;
}

function kioskApprovalDetailNumber(PDO $db, int $mode, string $identityId, string $token, bool $allowApprover = true): ?string
{
    // Decode the existing record reference, then independently check the assignment or requester.
    $encoded = base64_decode($token, true);
    if ($encoded === false) {
        return null;
    }
    $number = openssl_decrypt($encoded, 'AES-256-CBC', hash('sha256', $identityId), 0,
        substr(hash('sha256', 'p@yf@ct0rt34m2018'), 0, 16));
    if ($number === false || !preg_match('/\A[1-9][0-9]{0,17}\z/', $number)) {
        return null;
    }
    $query = $db->prepare('SELECT 1 FROM approval
        JOIN documentMaster ON documentMaster.docVal = approval.document
        WHERE documentMaster.dID = ? AND approval.appNo = ? AND (approval.id = ? OR (? = 1 AND approval.approver = ?))
        LIMIT 1');
    $query->execute([$mode, $number, $identityId, (int) $allowApprover, $identityId]);
    return $query->fetchColumn() ? $number : null;
}

function kioskApprovalDetails(PDO $db, string $type, int $mode, string $identityId, string $number, ?array $pendingDetails = null): array
{
    $details = $pendingDetails ?? kioskApplicationProcedure($db, 'sp_application_info', [
        0, $mode, $number, in_array($type, ['time-entry', 'overtime'], true) ? $identityId : 0, 'F',
        in_array($type, ['time-adjustment', 'schedule-change', 'offset'], true) ? '1991-01-01' : '', '',
    ], ['{}']);
    if ($details['rows'] === []) {
        return [];
    }
    $response = ['details' => $details, 'wizard' => kioskProcedureResult($db, 'sp_get_approval', [0, $mode, $number])];
    if ($type === 'leave') {
        $response['sched_list'] = kioskApplicationProcedure($db, 'sp_leave_get_request_list', [0, $number], ['{}']);
    }
    if ($type === 'official-business') {
        $response['officialbusinesslist'] = kioskApplicationProcedure($db, 'sp_ob_application_get_officialbusinesslist', [0, $number], ['{}']);
    }
    return $response;
}

function kioskClearanceQueue(PDO $db, string $identityId, bool $history): array
{
    $procedure = $history ? 'sp_get_clearance_for_approvalHistory' : 'sp_get_clearance_for_approval';
    $result = kioskProcedureResult($db, $procedure, [1, $identityId]);
    foreach ($result['rows'] as &$row) {
        $row['enc_id'] = base64_encode((string) kioskEncrypt((string) $row['cfAppNo'], $identityId));
    }
    return $result;
}

function kioskAssignedClearanceDetails(PDO $db, string $identityId, string $number, string $employee): array
{
    $result = kioskProcedureResult($db, 'sp_get_clearance_for_approval_details', [1, $number, $employee]);
    $result['rows'] = array_values(array_filter($result['rows'],
        static fn (array $row): bool => strcasecmp((string) ($row['cfApprover'] ?? ''), $identityId) === 0));
    return $result;
}

function kioskAssignedScheduleDay(PDO $db, string $identityId, string $date): ?array
{
    $result = kioskProcedureResult($db, 'sp_load_sched_day', [0, $identityId, $date, '']);
    return $result['num'] === 0 ? ($result['rows'][0] ?? null) : null;
}

function kioskCalendarScheduleChangeForm(PDO $db, string $identityId, string $date, array $day): array
{
    $pendingNumber = (int) ($day['AppNo'] ?? 0);
    $pending = $pendingNumber > 0 && ($day['appStatus'] ?? '') === 'P';
    $form = kioskApplicationForm($db, 'schedule-change', 6, $identityId, $pending ? $pendingNumber : 0);
    $form['schedule_date'] = $date;
    $form['request_token'] = $pending ? base64_encode((string) kioskEncrypt((string) $pendingNumber, $identityId)) : '0';
    $record = $form['sched_details']['rows'][0] ?? [];
    $record['scPreviousSched'] = $day['scheduleName'] ?? '';
    $record['scPayrollPeriod'] = implode(' to ', array_filter([$day['payrollPeriodFrom'] ?? '', $day['payrollPeriodTo'] ?? '']));
    $record['scAppDate'] = $day['AppDate'] ?? '';
    $form['sched_details']['rows'] = [$record];
    return $form;
}

const KIOSK_PROFILE_SECTIONS = [
    'contacts' => ['contacts', 'sp_myprofile_save_contact',
        ['name', 'relationship', 'mobileNo', 'alt_mobileNo', 'email']],
    'education' => ['educations', 'sp_myprofile_save_education',
        ['school', 'degree', 'major', 'yearFrom', 'yearTo']],
    'employment' => ['employments', 'sp_myprofile_save_employment',
        ['tin', 'employerName', 'dateFrom', 'dateTo']],
    'training' => ['trainings', 'sp_myprofile_save_training',
        ['description', 'dateFrom', 'dateTo', 'location']],
    'hmo-dependents' => ['hmos', 'sp_myprofile_save_hmo_dependent',
        ['firstName', 'middleName', 'lastName', 'birthDate', 'relationship', 'civilStatus', 'gender',
            'hmoDependent', 'hmoId', 'startDate', 'renewalDate']],
];

function kioskProfileDetails(PDO $db, string $id): array
{
    return [
        'my_profile_information' => dashboardProcedure($db, 'sp_myprofile_get_information', [1, $id]),
        'emergencycontacts' => kioskProfileSectionRows($db, 'contacts', $id),
        'education' => kioskProfileSectionRows($db, 'education', $id),
        'employment' => kioskProfileSectionRows($db, 'employment', $id),
        'training' => kioskProfileSectionRows($db, 'training', $id),
        'hmo' => kioskProfileSectionRows($db, 'hmo-dependents', $id),
        'payrollgroup' => dashboardProcedure($db, 'sp_get_payslip_param', [$id]),
        'hmoRange' => [],
    ];
}

function kioskProfilePayroll(PDO $db, string $id): array
{
    $movements = kioskProfilePayrollMovement($db, $id);
    return [
        'my_profile_payroll' => array_slice($movements, 0, 1),
        'my_profile_payroll_previous' => array_slice($movements, 1, 1),
        'my_profile_payroll_accoutability' => dashboardProcedure($db, 'sp_myprofile_get_payroll', [3, $id]),
        'my_profile_payroll_loan' => dashboardProcedure($db, 'sp_myprofile_get_payroll', [4, $id]),
        'my_profile_payroll_leave' => dashboardProcedure($db, 'sp_myprofile_get_payroll', [5, $id]),
        'emp_ytd_tax_years' => kioskProcedureResult($db, 'sp_emp_ytd_tax_years', [0]),
    ];
}

function kioskProfileValue(array $row, string $key): ?string
{
    $value = $row[$key] ?? '';
    if ((!is_string($value) && !is_int($value)) || strlen((string) $value) > 500) {
        respond(['message' => "Invalid $key."], 422);
    }
    $value = trim((string) $value);
    return in_array($value, ['', 'N/A', 'N/AA'], true) ? null : $value;
}

function kioskSaveProfileDetails(PDO $db, string $id, array $data): array
{
    $fields = ['firstName', 'middleName', 'lastName', 'suffix', 'birthdate', 'age', 'address', 'address2',
        'address3', 'citizenship', 'religion', 'gender', 'civilStatus', 'contactNo', 'emailAddress',
        'tinNo', 'sssNo', 'pagibigNo', 'hmoNo', 'prcNo', 'dateIssued', 'dateExpired'];
    $existing = dashboardProcedure($db, 'sp_myprofile_get_information', [1, $id])[0] ?? [];
    if ($existing === []) {
        respond(['message' => 'Employee profile not found.'], 404);
    }
    $data += $existing;
    $values = array_map(static fn (string $key): ?string => kioskProfileValue($data, $key), $fields);
    $email = $values[14];
    if ($values[0] === null || $values[2] === null || ($email !== null && !filter_var($email, FILTER_VALIDATE_EMAIL))) {
        respond(['message' => 'Enter a valid first name, last name and email address.'], 422);
    }
    $result = kioskProcedureResult($db, 'sp_myprofile_edit_information', [1, $id, ...$values, $id,
        date('Y-m-d H:i:s'), kioskProfileValue($data, 'batchId'), kioskProfileValue($data, 'birthPlace'),
        kioskProfileValue($data, 'paymentType')]);
    return ['status' => $result['num'], 'message' => $result['msg']];
}

function kioskSaveProfileSection(PDO $db, string $section, string $id, array $data): array
{
    [$key, $writer, $fields] = KIOSK_PROFILE_SECTIONS[$section];
    $known = kioskProfileSectionRows($db, $section, $id);
    $changes = [];
    foreach ([$key => 1, 'deletedRows' => 2] as $payload => $operation) {
        $rows = $data[$payload] ?? [];
        if (!is_array($rows) || !array_is_list($rows) || count($rows) > 100) {
            respond(['message' => 'Invalid profile rows.'], 422);
        }
        foreach ($rows as $row) {
            if (!is_array($row)) {
                respond(['message' => 'Invalid profile row.'], 422);
            }
            $code = kioskProfileValue($row, 'code');
            $line = kioskProfileValue($row, 'lineId');
            if ($code !== null || $line !== null || $operation === 2) {
                $owned = false;
                foreach ($known as $record) {
                    if ($code !== null && $line !== null && $code === (string) ($record['code'] ?? '')
                        && $line === (string) ($record['lineId'] ?? '')) {
                        $owned = true;
                        break;
                    }
                }
                if (!$owned) {
                    respond(['message' => 'A profile row no longer exists. Reload the profile.'], 409);
                }
            }
            $values = $operation === 2 ? array_fill(0, count($fields), null)
                : array_map(static fn (string $field): ?string => kioskProfileValue($row, $field), $fields);
            $changes[] = [$operation, $id, $code, $line, ...$values];
        }
    }

    $db->beginTransaction();
    try {
        // Serialize parallel updates for the same employee, including legacy line number generation.
        $lock = $db->prepare('SELECT code FROM identity WHERE identityId = ? FOR UPDATE');
        $lock->execute([$id]);
        $employeeCode = $lock->fetchColumn();
        $lock->closeCursor();
        if ($employeeCode === false) {
            $db->rollBack();
            return ['status' => 1, 'message' => 'Employee profile not found.'];
        }
        $nextLine = null;
        foreach ($changes as $args) {
            if ($args[2] === null) {
                $nextLine ??= kioskProfileNextLine($db, $section, (string) $employeeCode);
                $args[2] = (string) $employeeCode;
                $args[3] = (string) $nextLine++;
            }
            try {
                $result = kioskProcedureResult($db, $writer, $args);
            } catch (PDOException $error) {
                if ($section !== 'hmo-dependents' || $error->getCode() !== '42S22') {
                    throw $error;
                }
                $result = kioskProfileHmoCompatibility($db, $args);
            }
            if ($result['num'] !== 0) {
                $db->rollBack();
                return ['status' => 1, 'message' => $result['msg'] ?: 'The profile changes could not be saved.'];
            }
        }
        $db->commit();
    } catch (Throwable $error) {
        if ($db->inTransaction()) {
            $db->rollBack();
        }
        throw $error;
    }
    return ['status' => 0, 'message' => 'Profile changes saved.'];
}

function kioskStorePassword(PDO $db, array $account, string $encoded, bool $enable = false): void
{
    $username = $account['username'];
    $db->beginTransaction();
    try {
        $statement = $db->prepare(
            'UPDATE users SET password = ?, pStatus = IF(?, ?, pStatus)
             WHERE username = ? AND identityid = ? AND BINARY password = ? AND pStatus <> ? AND COALESCE(access_locked, 0) = 0'
        );
        $statement->execute([$encoded, (int) $enable, 'E', $username, $account['identityid'], $account['password'], 'T']);
        if ($statement->rowCount() !== 1) {
            throw new RuntimeException('The account password changed during this request.');
        }
        authProcedure($db, 'sp_portal_insert_user_password_logs', [0, $username, $encoded]);
        $db->commit();
    } catch (Throwable $error) {
        if ($db->inTransaction()) {
            $db->rollBack();
        }
        throw $error;
    }
}



function kioskCreateReportLink(PDO $db, array $params): string
{
    $base = kioskProcedureResult($db, 'sp_portal_url_maping', [1])['rows'][0]['url'] ?? '';
    $url = parse_url($base);
    if (!is_array($url) || empty($url['host']) || !in_array(strtolower($url['scheme'] ?? ''), ['https', 'http'], true)
        || isset($url['user']) || isset($url['fragment'])) {
        throw new RuntimeException('Report viewer configuration is unavailable.');
    }
    $id = bin2hex(random_bytes(32));
    $params = ['reportSource' => $params['reportSource']] + $params;
    $args = [];
    foreach ($params as $key => $value) {
        // Keep the legacy viewer's report and parameter separators intact.
        $args[] = $key . '=' . str_replace(['%2F', '%7E', '%7C'], ['/', '~', '|'], rawurlencode((string) $value));
    }
    $statement = kioskDatabase('pf-common')->prepare('INSERT INTO reportparameters (id, stringParams) VALUES (?, ?)');
    $statement->execute([$id, implode('&', $args)]);
    return $base . $id;
}



function kioskPasswordRecoveryAccount(PDO $db, string $email): ?array
{
    $query = $db->prepare('SELECT u.username, u.identityid, u.password FROM identity i
        JOIN users u ON u.identityid = i.identityId WHERE i.emailAddress = ?
        AND u.usertype = ? AND u.pStatus <> ? AND COALESCE(u.access_locked, 0) = 0 LIMIT 2');
    $query->execute([$email, 'user', 'T']);
    $accounts = $query->fetchAll();
    return count($accounts) === 1 ? $accounts[0] : null;
}



function kioskProfileSectionRows(PDO $db, string $section, string $id): array
{
    $sql = match ($section) {
        'contacts' => 'SELECT s.code, s.lineId, s.name, s.relationship, s.mobileNo, s.alt_mobileNo, s.email
            FROM employeecontacts s JOIN identity i ON i.code = s.code',
        'education' => 'SELECT s.code, s.lineId, s.school, s.degree, s.major, s.`from` AS yearFrom, s.`to` AS yearTo
            FROM employeeeducation s JOIN identity i ON i.code = s.code',
        'employment' => 'SELECT s.code, s.lineId, s.tinNo AS tin, s.company AS employerName,
                s.`from` AS dateFrom, s.`to` AS dateTo
            FROM employeeemployementhistory s JOIN identity i ON i.code = s.code',
        'training' => 'SELECT s.code, s.lineId, s.description, s.`from` AS dateFrom, s.`to` AS dateTo, s.places AS location
            FROM employeeseminarattended s JOIN identity i ON i.code = s.code',
        'hmo-dependents' => 'SELECT s.code, s.lineId, s.firstName, s.middleName, s.lastName, s.birthdate AS birthDate,
                s.relationship, s.hmoDependent, h.hmoId, h.startDate, h.renewalDate
            FROM employeedependent s JOIN identity i ON i.code = s.code
            LEFT JOIN (SELECT code, lineId, hmoId, startDate, renewalDate,
                    ROW_NUMBER() OVER (PARTITION BY code, lineId ORDER BY dt_created DESC) AS newest
                FROM employee_hmo_details WHERE hmoType = \'DEPENDENT\') h
                ON h.code = s.code AND h.lineId = s.lineId AND h.newest = 1',
    };
    $query = $db->prepare($sql . ' WHERE i.identityId = ? ORDER BY s.lineId');
    $query->execute([$id]);
    return $query->fetchAll();
}

function kioskProfilePayrollMovement(PDO $db, string $id): array
{
    $query = $db->prepare('SELECT i.identityId, m.code AS CODE, m.lineId, m.rate, m.rateType, m.dateEffective,
            m.dateEnd, m.cola, d.departmentName AS DepartmentName, v.divisionName AS DivisionName,
            p.positionName AS PositionName, l.laborName AS LaborName
        FROM identity i JOIN employeemovement m ON m.code = i.code
        LEFT JOIN department d ON d.departmentCode = m.departmentCode
        LEFT JOIN division v ON v.divisionCode = m.divisionCode
        LEFT JOIN position p ON p.positionCode = m.positionCode
        LEFT JOIN labor l ON l.laborCode = m.laborCode
        WHERE i.identityId = ? ORDER BY m.lineId DESC LIMIT 2');
    $query->execute([$id]);
    return $query->fetchAll();
}



function kioskDashboardPreferenceRows(PDO $db, string $id, bool $approver): array
{
    $restricted = ['ForApproval', 'ApplicationMonitoringperCut-Off', 'TotalEmployeeAppReceivedPerCutOff',
        'EmployeeBiometricsLogs', 'EmployeeSchedule'];
    $list = [];
    foreach (kioskDashboardSettings($db, $id) as $row) {
        if ((int) $row['visibility'] === 2 || (!$approver && in_array($row['rowName'], $restricted, true))) {
            continue;
        }
        $key = (string) $row['id'];
        $name = $row['titleName'] === 'annonucement' ? 'Announcements' : $row['titleName'];
        $list[$key] = ['id' => $key, 'name' => $name, 'group' => $row['headerName'],
            'visible' => (int) $row['visibility'] === 1];
    }
    return $list;
}



function kioskLoginFailureCount(PDO $db, string $database, string $username, array $settings, string $ip): int
{
    if (($settings['lockedOutRecoveryType'] ?? '') === 'auto') {
        $query = $db->prepare('SELECT COUNT(*) FROM `pf-common`.`user_failed_logins`
            WHERE `database` = ? AND username = ? AND attempted_at >= TIMESTAMPADD(MINUTE, ?, CURRENT_TIMESTAMP)');
        $query->execute([$database, $username, -max(1, (int) ($settings['lockedOutDuration'] ?? 15))]);
        return (int) $query->fetchColumn();
    }

    $query = $db->prepare('SELECT logAttempts FROM `pf-common`.`user_failed_logins`
        WHERE `database` = ? AND username = ? AND ip_address = ? ORDER BY attempted_at DESC LIMIT 1');
    $query->execute([$database, $username, $ip]);
    $previous = (int) $query->fetchColumn();
    $account = authProcedure($db, 'sp_portal_get_failed_login', [2, $username, '', '', 0, '', 0]);
    return max($previous, (int) ($account[0]['attempts'] ?? 0));
}



function kioskProfileHmoCompatibility(PDO $db, array $args): array
{
    [$operation, $id, $code, $line, $first, $middle, $last, $birth, $relationship,
        $civil, $gender, $dependent, $hmoId, $start, $renewal] = $args;
    if ($civil !== null || $gender !== null) {
        return ['num' => 1, 'msg' => 'This database does not store civil status or gender for dependents.'];
    }
    $next = $db->prepare('SELECT COALESCE(MAX(requestNo), 0) + 1 FROM employeedependent_changelogs WHERE code = ?');
    $next->execute([$code]);
    $requestNo = $next->fetchColumn();
    $existing = $db->prepare('SELECT 1 FROM employeedependent WHERE code = ? AND lineId = ?');
    $existing->execute([$code, $line]);
    $crud = $operation === 2 ? 'D' : ($existing->fetchColumn() ? 'U' : 'C');
    $record = $db->prepare("INSERT INTO employeedependent_changelogs
        (code, lineId, name, birthdate, relationship, firstName, middleName, lastName, hmoDependent,
         updateRequestedBy, updateRequestDate, updateStatus, requestNo, crud, source)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), 'P', ?, ?, 'Manual')");
    $name = $operation === 2 ? null : trim(($last ?? '') . ', ' . ($first ?? '') . ' ' . ($middle ?? ''), " ,");
    $record->execute([$code, $line, $name, $birth, $relationship, $first, $middle, $last,
        $dependent, $id, $requestNo, $crud]);
    if ($operation === 1 && ($hmoId !== null || $start !== null || $renewal !== null)) {
        $details = $db->prepare("INSERT INTO employee_hmo_details (code, lineId, hmoId, hmoType, startDate, renewalDate, dt_created)
            VALUES (?, ?, ?, 'DEPENDENT', ?, ?, NOW())");
        $details->execute([$code, $line, $hmoId, $start, $renewal]);
    }
    return ['num' => 0, 'msg' => 'Success'];
}

function kioskProfileNextLine(PDO $db, string $section, string $code): int
{
    $table = match ($section) {
        'contacts' => 'employeecontacts',
        'education' => 'employeeeducation',
        'employment' => 'employeeemployementhistory',
        'training' => 'employeeseminarattended',
        'hmo-dependents' => 'employeedependent',
    };
    $query = $db->prepare("SELECT GREATEST(
        (SELECT COALESCE(MAX(CAST(lineId AS UNSIGNED)), 0) FROM $table WHERE code = ?),
        (SELECT COALESCE(MAX(CAST(lineId AS UNSIGNED)), 0) FROM {$table}_changelogs WHERE code = ?)
    ) + 1");
    $query->execute([$code, $code]);
    return (int) $query->fetchColumn();
}




const KIOSK_HRIS_PERSONAL_FIELDS = [
    'firstName', 'middleName', 'lastName', 'suffix', 'birthdate', 'age', 'gender', 'civilStatus', 'contactNo',
    'emailAddress', 'address', 'address2', 'address3', 'tinNo', 'sssNo', 'pagibigNo', 'hmoNo', 'prcNo',
    'dateIssued', 'dateExpired', 'paymentType', 'batchId', 'birthPlace', 'citizenship', 'religion',
];

const KIOSK_HRIS_DEPENDENT_FIELDS = [
    'name', 'birthdate', 'relationship', 'firstName', 'middleName', 'lastName', 'hmoDependent',
];

function kioskScopedReviewer(array $user, string $configuration): bool
{
    $reviewers = array_map('trim', explode(',', kioskConfig($configuration)));
    return in_array($user['database'] . ':' . $user['identityId'], $reviewers, true);
}

function kioskHrisQueue(PDO $db, string $reviewer, string $section, string $status, ?array $employees): array
{
    $sql = $section === 'personal'
        ? 'FROM identity_changelogs c JOIN identity i ON i.identityId = c.identityId'
        : 'FROM employeedependent_changelogs c JOIN identity i ON i.code = c.code';
    $scope = $employees === null ? '' : ' AND i.identityId IN (' . implode(',', array_fill(0, count($employees), '?')) . ')';
    $query = $db->prepare("SELECT i.identityId AS employee, CONCAT_WS(' ', i.firstName, i.lastName) AS name,
            c.requestNo AS request, c.updateRequestDate AS requestedAt, c.updateStatus AS status
        $sql WHERE c.updateStatus = ? AND i.identityId <> ? $scope
        ORDER BY c.updateRequestDate DESC, c.requestNo DESC LIMIT 200");
    $query->execute([$status, $reviewer, ...($employees ?? [])]);
    return $query->fetchAll();
}

function kioskHrisReview(PDO $db, string $section, string $id, int $number): array
{
    $personal = $section === 'personal';
    $table = $personal ? 'identity_changelogs' : 'employeedependent_changelogs';
    $join = $personal ? 'i.identityId = c.identityId' : 'i.code = c.code';
    $query = $db->prepare("SELECT c.* FROM $table c JOIN identity i ON $join
        WHERE i.identityId = ? AND c.requestNo = ? LIMIT 2");
    $query->execute([$id, $number]);
    $rows = $query->fetchAll();
    if (count($rows) !== 1) {
        throw new DomainException('This request is unavailable or has duplicate records.');
    }

    $request = $rows[0];
    $operation = $personal ? 'U' : (string) $request['crud'];
    $fields = array_flip($personal ? KIOSK_HRIS_PERSONAL_FIELDS : KIOSK_HRIS_DEPENDENT_FIELDS);
    if ($personal) {
        $query = $db->prepare('SELECT * FROM identity WHERE identityId = ?');
        $query->execute([$id]);
        $current = array_intersect_key($query->fetch() ?: [], $fields);
        $query = $db->prepare('SELECT * FROM identity_history WHERE identityId = ? AND requestNo = ? LIMIT 2');
        $query->execute([$id, $number]);
        $snapshots = $query->fetchAll();
        $previous = count($snapshots) === 1 ? array_intersect_key($snapshots[0], $fields) : $current;
    } else {
        $query = $db->prepare('SELECT * FROM employeedependent WHERE code = ? AND lineId = ? LIMIT 2');
        $query->execute([$request['code'], $request['lineId']]);
        $matches = $query->fetchAll();
        if (count($matches) > 1) {
            throw new DomainException('The dependent has duplicate records. Resolve them before approving this request.');
        }
        $previous = $current = array_intersect_key($matches[0] ?? [], $fields);
    }

    $changes = [];
    $conflict = $personal && count($snapshots) !== 1;
    $pending = $request['updateStatus'] === 'P';
    foreach ($fields as $key => $_) {
        $before = $previous[$key] ?? null;
        $now = $current[$key] ?? null;
        $after = $operation === 'D' ? null : $request[$key];
        if ((string) $before !== (string) $after) {
            $changes[] = ['field' => $key, 'before' => $before, 'after' => $after];
            $conflict = $conflict || ($pending && (string) $before !== (string) $now && (string) $now !== (string) $after);
        }
    }
    if (!empty($request['updateRequestedBy']) && $request['updateRequestedBy'] !== $id) {
        $conflict = true;
    }
    return ['status' => $request['updateStatus'], 'operation' => $operation, 'changes' => $changes,
        'reviewedBy' => $request['updateApprovedBy'], 'reviewedAt' => $request['updateApprovedDate'],
        'canApprove' => !$conflict && ($personal || ($operation === 'C' ? $current === [] : $current !== [])),
        'version' => hash('sha256', serialize([$request, $previous, $current])),
        'code' => (string) $request['code'], 'line' => $request['lineId'] ?? null];
}

function kioskHrisApplyDecision(PDO $db, string $section, string $id, int $number, string $decision,
    string $reviewer, array $review): void
{
    $personal = $section === 'personal';
    $log = $personal ? 'identity_changelogs' : 'employeedependent_changelogs';
    $ownerField = $personal ? 'identityId' : 'code';
    $owner = $personal ? $id : $review['code'];
    if ($decision === 'A') {
        if (!$review['canApprove'] || !in_array($review['operation'], ['C', 'U', 'D'], true)) {
            throw new DomainException('This request conflicts with the current record. Reject it and ask the employee to resubmit.');
        }
        if (!$personal) {
            $latest = $db->prepare("SELECT 1 FROM employeedependent_changelogs
                WHERE code = ? AND lineId = ? AND requestNo > ? AND updateStatus = 'A' LIMIT 1");
            $latest->execute([$owner, $review['line'], $number]);
            if ($latest->fetchColumn()) {
                throw new DomainException('A newer change for this dependent has already been approved.');
            }
        }

        if ($review['operation'] === 'D') {
            $statement = $db->prepare('DELETE FROM employeedependent WHERE code = ? AND lineId = ?');
            $statement->execute([$owner, $review['line']]);
        } elseif ($review['operation'] === 'C') {
            $fields = array_column($review['changes'], 'field');
            $columns = implode(', ', array_map(static fn (string $field): string => "`$field`", $fields));
            if ($columns === '') {
                throw new DomainException('The request does not contain dependent information.');
            }
            $placeholders = str_repeat('?, ', count($fields) - 1) . '?';
            $statement = $db->prepare("INSERT INTO employeedependent (code, lineId, $columns) VALUES (?, ?, $placeholders)");
            $statement->execute([$owner, $review['line'], ...array_column($review['changes'], 'after')]);
        } elseif ($review['changes'] !== []) {
            $assignments = implode(', ', array_map(static fn (array $change): string => "`{$change['field']}` = ?", $review['changes']));
            $target = $personal ? 'identity WHERE identityId = ?' : 'employeedependent WHERE code = ? AND lineId = ?';
            $predicate = strpos($target, ' WHERE ');
            $statement = $db->prepare('UPDATE ' . substr($target, 0, $predicate) . " SET $assignments" . substr($target, $predicate));
            $keys = $personal ? [$id] : [$owner, $review['line']];
            $statement->execute([...array_column($review['changes'], 'after'), ...$keys]);
        }
    }

    $statement = $db->prepare("UPDATE $log SET updateStatus = ?, updateApprovedBy = ?, updateApprovedDate = NOW()
        WHERE $ownerField = ? AND requestNo = ? AND updateStatus = 'P'");
    $statement->execute([$decision, $reviewer, $owner, $number]);
    if ($statement->rowCount() !== 1) {
        throw new DomainException('The request was already reviewed. Refresh the queue.');
    }
}



const KIOSK_APPRAISAL_SECTIONS = [
    'core' => ['appraisalform_core_competency', ['afRequiredProficiency', 'afActualProficiency', 'afGap', 'afRemarks']],
    'job' => ['appraisalform_jobspecific_competency', ['afJobDescription', 'afRequiredProficiency', 'afActualProficiency', 'afGap', 'afRemarks']],
    'goals' => ['appraisalform_goals', ['afGoal', 'afEquivalentScore', 'afComments']],
    'annualGoals' => ['appraisalform_goals_year', ['afGoal', 'afKeyPerformance', 'afRemarks']],
    'development' => ['appraisalform_individual_plan', ['afSummaryCompetency', 'afRequired', 'afActual', 'afGap', 'afDevAction']],
];

function kioskAppraisalAssigned(PDO $db, string $id): array
{
    $results = authProcedure($db, 'sp_portal_appraisal_get', [2, $id, '']);
    $fields = array_flip(['afAppNo', 'afID', 'afName', 'afAppDate', 'afReviewDateFrom', 'afReviewDateTo', 'templateCode',
        'templateLineId', 'payrollPeriodApproverLocked']);
    $rows = [];
    foreach ($results as $row) {
        if (empty($row['afAppNo']) || ($row['afStatus'] ?? null) !== 'P' || $row['afID'] === $id) {
            continue;
        }
        $number = $row['afAppNo'];
        if (!isset($rows[$number])) {
            $rows[$number] = array_intersect_key($row, $fields);
        } elseif ((int) ($row['payrollPeriodApproverLocked'] ?? 0) === 1
            || $rows[$number]['templateLineId'] !== $row['templateLineId']
            || $rows[$number]['templateCode'] !== $row['templateCode']) {
            $rows[$number]['payrollPeriodApproverLocked'] = 1;
        }
    }
    return $rows;
}

function kioskAppraisalForm(PDO $db, string $id, string $number, bool $reviewer): ?array
{
    $assignment = $reviewer ? (kioskAppraisalAssigned($db, $id)[$number] ?? null) : null;
    if ($reviewer && $assignment === null) {
        return null;
    }
    $employee = $reviewer ? (string) $assignment['afID'] : $id;
    $form = authProcedure($db, 'sp_portal_appraisal_get_application', [1, $employee, $number])[0] ?? null;
    if ($form === null) {
        return null;
    }

    $sections = [];
    $mode = 0;
    foreach (KIOSK_APPRAISAL_SECTIONS as $key => [, $fields]) {
        $rows = authProcedure($db, 'sp_portal_appraisal_table_link_get', [++$mode, $employee, $number]);
        $allowed = array_flip(['afLineId', ...$fields]);
        $sections[$key] = [];
        foreach ($rows as $row) {
            if ((string) $row['afIdentityId'] === $employee) {
                $sections[$key][] = array_intersect_key($row, $allowed);
            }
        }
    }
    $header = array_intersect_key($form, array_flip(['afAppNo', 'afName', 'afStatus', 'afReviewDateFrom', 'afReviewDateTo',
        'performanceCompetency', 'performanceGoals', 'perfomanceRatings', 'performanceEquivalent', 'performanceComments',
        'afSignedByEmployeeDate', 'afAction']));
    return ['header' => $header, 'sections' => $sections, 'signed' => !empty($form['afSignedByEmployee']),
        'canSign' => !$reviewer && in_array($form['afStatus'], ['P', 'A'], true)
            && !empty($form['afEvaluatedBy']) && empty($form['afSignedByEmployee']),
        'canReview' => $reviewer && (int) ($assignment['payrollPeriodApproverLocked'] ?? 0) !== 1
            && in_array((int) $assignment['templateLineId'], [1, 2, 3, 4], true)
            && ((int) $assignment['templateLineId'] !== 4 || in_array((string) ($form['afAction'] ?? ''), ['', 'none'], true)),
        'stage' => $assignment['templateLineId'] ?? null];
}

function kioskSubmitAppraisalReview(PDO $db, string $reviewer, string $number, array $data): void
{
    $summary = kioskApplicationInput($data, ['rating' => 'required|string|max:10', 'stage' => 'required|integer|in:1,2,3,4',
        'equivalent' => 'required|string|max:100', 'comments' => 'nullable|string|max:250']);
    if (!is_numeric($summary['rating']) || (float) $summary['rating'] < 0 || (float) $summary['rating'] > 100) {
        throw new DomainException('Enter a rating between 0 and 100.');
    }
    $sections = $data['sections'] ?? null;
    if (!is_array($sections) || array_diff_key($sections, KIOSK_APPRAISAL_SECTIONS)) {
        throw new DomainException('Invalid appraisal sections.');
    }
    $validated = [];
    foreach ($sections as $section => $rows) {
        if (!is_array($rows) || !array_is_list($rows) || count($rows) > 100) {
            throw new DomainException('Invalid appraisal rows.');
        }
        [, $fields] = KIOSK_APPRAISAL_SECTIONS[$section];
        $usedLines = [];
        foreach ($rows as $index => $row) {
            if (!is_array($row)) {
                throw new DomainException('Invalid appraisal row.');
            }
            $values = array_map(static fn (string $field): ?string => kioskProfileValue($row, $field), $fields);
            if (count(array_filter($values, static fn (?string $value): bool => $value !== null)) > 0) {
                $line = $row['afLineId'] ?? (string) ($index + 1);
                if ((!is_int($line) && !is_string($line)) || !preg_match('/\A[A-Za-z0-9_-]{1,30}\z/', (string) $line)
                    || isset($usedLines[$line])) {
                    throw new DomainException('Appraisal row identifiers must be present and unique within each section.');
                }
                $usedLines[$line] = true;
                $validated[$section][] = [$line, ...$values];
            }
        }
        $validated[$section] ??= [];
    }

    $db->beginTransaction();
    try {
        $header = $db->prepare('SELECT afID, afStatus, afAction FROM appraisalform WHERE afAppNo = ? FOR UPDATE');
        $header->execute([$number]);
        $form = $header->fetch();
        $header->closeCursor();
        $assignment = kioskAppraisalAssigned($db, $reviewer)[$number] ?? null;
        if (!$form || !$assignment || $form['afStatus'] !== 'P' || $form['afID'] !== $assignment['afID']
            || (int) ($assignment['payrollPeriodApproverLocked'] ?? 0) === 1) {
            throw new DomainException('This appraisal is no longer assigned to you or is payroll-locked.');
        }
        $stage = (int) $assignment['templateLineId'];
        if ($stage !== (int) $summary['stage']) {
            throw new DomainException('The appraisal stage changed. Reload the queue.');
        }
        $stamp = [1 => 'afEvaluatedBy', 2 => 'afEndorsedBy', 3 => 'afRecoApproval', 4 => 'afWitnessBy'][$stage] ?? null;
        if ($stamp === null || ($stage === 4 && !in_array((string) ($form['afAction'] ?? ''), ['', 'none'], true))) {
            throw new DomainException('This final appraisal includes a personnel action that requires the existing Payfactor workflow.');
        }

        foreach ($validated as $section => $rows) {
            [$table, $fields] = KIOSK_APPRAISAL_SECTIONS[$section];
            $delete = $db->prepare("DELETE FROM $table WHERE afAppNo = ? AND afIdentityId = ?");
            $delete->execute([$number, $form['afID']]);
            $columns = implode(', ', $fields);
            $params = rtrim(str_repeat('?, ', count($fields)), ', ');
            $insert = $db->prepare("INSERT INTO $table
                (afAppNo, afIdentityId, afLineId, afAppDate, afStatus, afType, afApprover, afApprovedDateTime, $columns)
                VALUES (?, ?, ?, CURDATE(), 'A', 'PROB', ?, NOW(), $params)");
            foreach ($rows as $row) {
                $line = array_shift($row);
                $values = $row;
                $insert->execute([$number, $form['afID'], $line, $reviewer, ...$values]);
            }
        }

        $approval = $db->prepare("UPDATE approval SET decision = 'A', approver = ?, remarks = ?, approvedDate = NOW()
            WHERE appNo = ? AND id = ? AND document = 'appraisal' AND templateCode = ? AND templateLineId = ? AND decision = 'F'");
        $approval->execute([$reviewer, $summary['comments'] ?? '', $number, $form['afID'], $assignment['templateCode'], $stage]);
        if ($approval->rowCount() !== 1) {
            throw new DomainException('The appraisal stage changed. Reload the queue.');
        }
        $next = $db->prepare("UPDATE approval SET decision = 'F' WHERE appNo = ? AND id = ? AND document = 'appraisal'
            AND templateCode = ? AND templateLineId = ? AND decision = 'P'");
        $next->execute([$number, $form['afID'], $assignment['templateCode'], $stage + 1]);
        $status = $stage === 4 && $next->rowCount() === 0 ? 'A' : 'P';
        $update = $db->prepare("UPDATE appraisalform SET perfomanceRatings = ?, performanceEquivalent = ?, performanceComments = ?,
            $stamp = ?, {$stamp}Date = NOW(), afStatus = ? WHERE afAppNo = ? AND afID = ?");
        $update->execute([$summary['rating'], $summary['equivalent'], $summary['comments'] ?? '', $reviewer, $status, $number, $form['afID']]);
        $db->commit();
    } catch (Throwable $error) {
        $db->rollBack();
        throw $error;
    }
}




function kioskRbpLaunchEnabled(string $database): bool
{
    return strlen(kioskConfig('RBP_KIOSK_SECRET')) >= 32
        && in_array($database, array_map('trim', explode(',', kioskConfig('RBP_KIOSK_DATABASES'))), true);
}

function kioskRbpHandoff(string $identity, string $database, int $expires, string $secret): string
{
    $claims = json_encode(compact('identity', 'database') + ['exp' => $expires], JSON_THROW_ON_ERROR);
    $encoded = rtrim(strtr(base64_encode($claims), '+/', '-_'), '=');
    return $encoded . '.' . hash_hmac('sha256', 'payfactor-rbp:' . $encoded, $secret);
}



function kioskHrClearanceQueue(PDO $db): array
{
    return $db->query("SELECT Name, cfID, cfAppNo, cfApprovedDateTime FROM (
        SELECT TRIM(CONCAT_WS(' ', i.firstName, NULLIF(i.middleName, ''), i.lastName)) AS Name,
            c.cfID, c.cfAppNo, c.cfApprovedDateTime,
            ROW_NUMBER() OVER (PARTITION BY c.cfID ORDER BY c.cfAppNo DESC, c.cfApprovedDateTime DESC) AS entry
        FROM clearanceform c LEFT JOIN identity i ON i.identityId = c.cfID
        WHERE c.cfApprovedDateTime IS NOT NULL
    ) reviewed WHERE entry = 1 ORDER BY cfApprovedDateTime DESC, cfAppNo DESC")->fetchAll();
}



function kioskHrisScope(PDO $db, array $user): array
{
    if (kioskScopedReviewer($user, 'KIOSK_HRIS_APPROVERS')) {
        return ['personal' => null, 'dependents' => null];
    }
    $access = ['personal' => [], 'dependents' => []];
    try {
        $query = $db->prepare("SELECT DISTINCT o.id, t.HRISApprovalDetails
            FROM approvaltemplates t JOIN approvaltemplateoriginator o ON o.code = t.code
            JOIN approvaltemplatestages ts ON ts.code = t.code
            JOIN approvalstages s ON s.stageCode = ts.stageCode
            JOIN approvalstagedetails sd ON sd.code = s.code
            WHERE t.HRISApproval = 1 AND sd.id = ? AND o.id <> ?
            AND NOT EXISTS (SELECT 1 FROM approvaltemplatestages other WHERE other.code = ts.code AND other.lineId <> ts.lineId)");
        $query->execute([$user['identityId'], $user['identityId']]);
        foreach ($query->fetchAll() as $row) {
            $settings = json_decode((string) $row['HRISApprovalDetails'], true)['Hris'] ?? [];
            $personal = $settings['PersonalInformation'] ?? [];
            $identity = $personal['Identity'] ?? [];
            if (empty($settings['show']) || empty($personal['show']) || empty($identity['show'])) {
                continue;
            }
            foreach (['personal' => 'PersonalInformation', 'dependents' => 'Dependent'] as $type => $node) {
                if (!empty($identity[$node]['show'])) {
                    $access[$type][] = (string) $row['id'];
                }
            }
        }
    } catch (PDOException $error) {
        if ($error->getCode() !== '42S22') {
            throw $error;
        }
    }
    return $access;
}

