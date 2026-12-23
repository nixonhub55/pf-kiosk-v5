<?php

declare(strict_types=1);

use Symfony\Component\Mailer\Mailer;
use Symfony\Component\Mailer\Transport;
use Symfony\Component\Mime\Email;

function kioskDecryptCompanyMailPassword(string $encryptedPassword): string
{
    $secretKey = hash('sha256', 'ftsi');
    $secretIv = substr(hash('sha256', 'p@yf@ct0rt34m2018'), 0, 16);
    $password = openssl_decrypt(base64_decode($encryptedPassword), 'AES-256-CBC', $secretKey, 0, $secretIv);
    if ($password === false) {
        throw new RuntimeException('Company mail password could not be decrypted.');
    }

    return $password;
}

function kioskLegacyMailHtml(string $header, string $body): string
{
    $serverDate = (new DateTimeImmutable('now', new DateTimeZone('Asia/Manila')))->format('Y-m-d H:i:s A');
    $safeHeader = htmlspecialchars($header, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
    $footer = "<b style='color:red'>Note</b>:<i>We cannot receive your reply here. Thank you!</i>";

    return '<style>body{background-color:#E4E2F5;padding:20px;font-family:Arial,sans-serif}'
        . '.footer-content{overflow:hidden}.footer-left{float:left;font-size:12px}'
        . '.footer-right{float:right;font-size:12px}</style><body><h3>' . $safeHeader . '</h3><p>' . $body
        . "</p><br><br><hr style='height:2px;border-width:0;color:gray;background-color:gray'>"
        . '<footer><div class="footer-content"><p class="footer-left">' . $footer
        . '</p><p class="footer-right"><b>Server Date</b>: ' . $serverDate . '</p></div></footer></body>';
}

function kioskMailPortalUrl(): string
{
    $configured = trim(kioskConfig('KIOSK_APP_URL'));
    if ($configured !== '') {
        return rtrim($configured, '/') . '/';
    }

    $host = $_SERVER['HTTP_HOST'] ?? '';
    if ($host === '') {
        return '/';
    }
    $scheme = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ? 'https' : 'http';
    $script = str_replace('\\', '/', $_SERVER['SCRIPT_NAME'] ?? '');
    $base = preg_replace('~/api(?:/.*)?$~', '/', $script) ?: '/';

    return $scheme . '://' . $host . rtrim($base, '/') . '/';
}

/** Send application notifications after a successful operation. Delivery failure never changes the application result. */
function kioskNotify(PDO $db, array $user, string $title, array $recipients, string $subject, string $body,
    string $header = "Hi Ma'am/Sir", array $attachments = []): bool
{
    if (strtolower(kioskConfig('APP_ENV', 'production')) === 'local') {
        // Match the old sendEmail() behavior: local redirect runs before validating
        // the application recipient, so an empty employee email still reaches the test inbox.
        $recipients = ['nixonisomail@gmail.com'];
    }
    $recipients = array_values(array_unique(array_filter($recipients,
        static fn ($address): bool => is_string($address) && filter_var($address, FILTER_VALIDATE_EMAIL) !== false)));
    if ($recipients === []) {
        return false;
    }

    $settings = false;
    $status = 'Failed';
    $errorMessage = '';
    $delivered = false;

    try {
        $settings = $db->query('SELECT protocol, smtpHost, smtpPort, authType, kioskEmail, password,
            defaultSenderName FROM companysetting LIMIT 1')->fetch();
        if (!$settings || !filter_var($settings['kioskEmail'], FILTER_VALIDATE_EMAIL)) {
            throw new RuntimeException('Mail settings unavailable.');
        }
        if (strtolower((string) $settings['protocol']) !== 'smtp') {
            throw new RuntimeException('Unsupported mail transport.');
        }
        $password = kioskDecryptCompanyMailPassword((string) $settings['password']);

        require_once dirname(__DIR__) . '/vendor/autoload.php';
        $scheme = strtolower((string) $settings['authType']) === 'ssl' ? 'smtps' : 'smtp';
        $host = (string) $settings['smtpHost'];
        $port = (int) $settings['smtpPort'];
        $dsn = $scheme . '://' . rawurlencode((string) $settings['kioskEmail']) . ':'
            . rawurlencode($password) . '@' . $host . ':' . $port;
        $mailer = new Mailer(Transport::fromDsn($dsn));
        $message = (new Email())->from(new Symfony\Component\Mime\Address(
            (string) $settings['kioskEmail'], (string) $settings['defaultSenderName']))
            ->to(...$recipients)->subject($subject)->html(kioskLegacyMailHtml($header, $body))
            ->text($header . "\n\n" . trim(strip_tags(str_replace(['<br>', '<br/>', '<br />', '</br>'], "\n", $body)))
                . "\n\nNote: We cannot receive your reply here. Thank you!\nServer Date: "
                . (new DateTimeImmutable('now', new DateTimeZone('Asia/Manila')))->format('Y-m-d H:i:s A'));
        foreach ($attachments as $attachment) {
            if (is_string($attachment) && is_file($attachment) && !is_link($attachment)) {
                $message->attachFromPath($attachment, 'HRD-Certificate.pdf', 'application/pdf');
            }
        }
        $mailer->send($message);
        $status = 'Success';
        $delivered = true;
    } catch (Throwable $error) {
        $errorMessage = $error->getMessage();
        error_log('Kiosk notification could not be delivered (' . get_class($error) . ': ' . $error->getCode() . ').');
    }

    if (is_array($settings)) {
        try {
            kioskProcedureResult($db, 'sp_email_hist', [0, (string) $settings['kioskEmail'], (string) $recipients[0],
                $header, $body, (string) $settings['protocol'], (string) $settings['smtpHost'], $status,
                substr($errorMessage, 0, 500)]);
        } catch (Throwable $error) {
            error_log('Kiosk email history could not be recorded (' . get_class($error) . ': ' . $error->getCode() . ').');
        }
    }

    return $delivered;
}

function kioskNotifyPending(PDO $db, array $user, int $mode, string $title, string $number): void
{
    try {
        $approvers = kioskProcedureResult($db, 'sp_approval_get_authorizer', [0, 1, $user['identityId'], $mode, 0]);
        if ($approvers['num'] !== 0) {
            return;
        }
        $applicant = kioskProcedureResult($db, 'sp_app_user_info', [0, $number, $mode]);
        if ($applicant['num'] !== 0 || empty($applicant['rows'])) {
            return;
        }
        $name = htmlspecialchars((string) ($applicant['rows'][0]['fullName'] ?? ''), ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
        $url = htmlspecialchars(kioskMailPortalUrl(), ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
        $body = "You have received a $title request submitted by $name, which is now pending your review and approval."
            . "</br></br>Application #:$number.</br></br>To review and take action on this request, please click the link below:<br>"
            . "<i style='color:blue'><u>$url</u></i>";
        kioskNotify($db, $user, $title, array_column($approvers['rows'], 'emailAddress'),
            "Kiosk Update $title Request Pending Approval", $body);
    } catch (Throwable $error) {
        error_log('Kiosk approver notification could not be prepared.');
    }
}

function kioskNotifyDecision(PDO $db, array $user, int $mode, string $title, string $number, bool $approved,
    array $attachments = []): bool
{
    try {
        $applicant = kioskProcedureResult($db, 'sp_app_user_info', [0, $number, $mode]);
        // The legacy flow used the returned rows directly. Some deployments do not
        // populate @num for this procedure, so requiring num === 0 silently skips mail.
        if (empty($applicant['rows'])) {
            error_log("Kiosk decision notification has no applicant row for $title request $number.");
            return false;
        }
        $addresses = array_column($applicant['rows'], 'emailAddress');
        $next = $approved ? kioskProcedureResult($db, 'sp_get_next_authorizer', [0, $mode, $number]) : ['rows' => []];
        $forwarded = !empty($next['rows']);
        $delivered = true;
        $url = htmlspecialchars(kioskMailPortalUrl(), ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
        $appDate = htmlspecialchars((string) ($applicant['rows'][0]['appDate'] ?? ''), ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
        $approverName = htmlspecialchars((string) ($user['name'] ?? ''), ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
        $subject = "Kiosk Update: Your $title Request # [$number]";
        if ($forwarded) {
            $names = array_map(static fn ($row): string => htmlspecialchars((string) ($row['authorizer'] ?? ''),
                ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'), $next['rows']);
            $stage = htmlspecialchars((string) ($next['rows'][0]['stageName'] ?? ''), ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
            $body = "Your $title request, submitted on $appDate, has been approved by $approverName."
                . '</br></br>The request has been forwarded to ' . implode(', ', $names)
                . " for review at the $stage stage.</br></br>To review and take action on this request, please click the link below:<br>"
                . "<i style='color:blue'><u>$url</u></i>";
            $delivered = kioskNotify($db, $user, $title, $addresses, $subject, $body,
                attachments: $attachments) && $delivered;
        } elseif ($approved) {
            $body = "We are pleased to inform you that your $title request, submitted on $appDate, has been fully approved."
                . "</br>The request has successfully completed all required approval stages.</br></br>"
                . "You may log in to the kiosk portal to view the final status and details of your request:<br>"
                . "<i style='color:blue'><u>$url</u></i>";
            $delivered = kioskNotify($db, $user, $title, $addresses, $subject, $body,
                attachments: $attachments) && $delivered;
        } else {
            $body = "Your $title request, submitted on $appDate, has been rejected by $approverName."
                . "</br></br>To review and take action on this request, please click the link below:<br>"
                . "<i style='color:blue'><u>$url</u></i>";
            $delivered = kioskNotify($db, $user, $title, $addresses, $subject, $body) && $delivered;
        }
        if ($forwarded) {
            $name = htmlspecialchars((string) ($applicant['rows'][0]['fullName'] ?? ''), ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
            $body = "You have received a $title request submitted by $name, which is now pending your review and approval."
                . "</br></br>Application #:$number.</br></br>To review and take action on this request, please click the link below:<br>"
                . "<i style='color:blue'><u>$url</u></i>";
            $delivered = kioskNotify($db, $user, $title, array_column($next['rows'], 'emailAddress'),
                "Kiosk Update $title Request Pending Approval", $body, attachments: $attachments) && $delivered;
        }
        return $delivered;
    } catch (Throwable $error) {
        error_log('Kiosk decision notification could not be prepared (' . get_class($error) . ': ' . $error->getCode() . ').');
        return false;
    }
}
