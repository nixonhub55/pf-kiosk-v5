<?php

namespace App\Http\Controllers\Api\Auth;

use App\Http\Controllers\Controller;
use App\Models\Authentication;
use App\Models\CompanyPassword;
use App\Models\PasswordModel;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

/**
 * Forgot-password flow for the React app, mirroring Blade's
 * Traffic::changePass steps (sp_portal_forgot_password_validation
 * modes 2-5) with server-side session state between steps:
 * email -> OTP -> new password. Steps cannot be skipped or
 * retargeted: the email, OTP reference, verified step, and resolved
 * identity all live in the server session.
 */
class ForgotPasswordController extends Controller
{
    /** Max wrong OTP submissions per code before the flow is locked (status 429). */
    private const MAX_OTP_ATTEMPTS = 5;

    /**
     * Persistent (cross-session) throttles keyed by database + email, so
     * requesting a fresh code cannot reset the guessing budget:
     * at most 3 codes emailed per window and 10 failed verifications
     * per window. Deliberately account-scoped rather than locking the
     * account itself, so an attacker cannot lock the victim out.
     */
    private const MAX_CODES_PER_WINDOW = 3;

    private const MAX_FAILURES_PER_WINDOW = 10;

    private const WINDOW_SECONDS = 3600;
    public function __construct(
        private readonly Authentication $authentication,
        private readonly CompanyPassword $companyPassword,
        private readonly PasswordModel $passwordModel,
    ) {}

    /**
     * Step 1: validate the email for the selected database and email
     * an OTP (mirrors changePass mode 2).
     */
    public function requestOtp(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'database' => 'required|string',
            'email' => 'required|email',
        ]);

        $database = $validated['database'];
        $email = $validated['email'];

        session()->put('database', $database);
        DB::purge('mysql');
        config(['database.connections.mysql.database' => $database]);
        DB::reconnect('mysql');

        $this->loadCompanyPasswordSettings();

        $codeKey = $this->throttleKey('codes', $email);

        if ($this->windowCount($codeKey) >= self::MAX_CODES_PER_WINDOW) {
            return response()->json(['message' => 'Too many verification codes requested. Please try again later.'], 429);
        }

        $start = microtime(true);
        $this->authentication->sp_userAuditTrails(1, 'Forgot Password', 'Info', '', $start);
        session()->forget(['forgot_email', 'forgot_refno', 'forgot_step', 'forgot_identity_id', 'forgot_otp_attempts']);
        session()->put('forgot_email', $email);

        $result = $this->passwordModel->sp_portal_forgot_password_validation([2, $email, '', '', '', '']);
        $errNum = $result['num'] ?? 1;
        $errMsg = $result['msg'] ?? '';

        $this->authentication->sp_userAuditTrails(
            1,
            'Forgot Password -> Email Verification',
            $errNum == 1 ? 'Warning' : 'Success',
            $errNum == 0 ? '' : $errMsg,
            $start
        );

        if ($errNum != 0) {
            return response()->json(['message' => $errMsg ?: 'Email not found.'], 422);
        }

        $newOtp = $this->authentication->generateOTP(6);
        session()->put('forgot_refno', $newOtp['RefNo']);

        $mail = new Request([
            'subject' => 'Pay Factor OTP',
            'sendTo' => $email,
            'CcTo' => [],
            'header' => ['Dear ' . $errMsg . ','],
            'content' => [
                "Please use the OTP below to verify your password change request.
                <h1>" . $newOtp['OTP'] . "</h1>
                Reference No.: <u>" . $newOtp['RefNo'] . "</u><br><br>
                For your security, please do not share this OTP with anyone.",
            ],
            'footer' => ["<b style='color:red'>Note</b>:<i>This is an automated notification. Replies to this message will not be received</i>"],
        ]);

        $isEmailSuccess = $this->authentication->sendEmail($mail);

        if ($isEmailSuccess == 0) {
            $this->authentication->sp_userAuditTrails(1, 'Forgot Password -> Send Email', 'Failed', 'Sending Email Failed.', $start);

            return response()->json(['message' => 'Sending Email Failed. Please contact administrator.'], 500);
        }

        $this->authentication->sp_userAuditTrails(1, 'Forgot Password -> Send Email', 'Success', 'Reference#:' . $newOtp['RefNo'], $start);
        $this->windowHit($codeKey);
        $this->authentication->sp_portal_otp([0, $email, $newOtp['RefNo'], $newOtp['OTP']]);
        session()->put('forgot_step', 'email');
        session()->put('forgot_otp_attempts', 0);

        return response()->json([
            'success' => true,
            'refno' => $newOtp['RefNo'],
            'attemptsRemaining' => self::MAX_OTP_ATTEMPTS,
            'maxAttempts' => self::MAX_OTP_ATTEMPTS,
        ]);
    }

    /**
     * Step 2: verify the emailed OTP (mirrors changePass mode 3).
     */
    public function verifyOtp(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'otp' => 'required|string',
        ]);

        if (!session()->get('forgot_email') || session()->get('forgot_step') !== 'email') {
            return response()->json(['message' => 'Please request an OTP first.'], 422);
        }

        $this->switchToSessionDatabase();

        $failKey = $this->throttleKey('failures', (string) session()->get('forgot_email'));

        if ($this->windowCount($failKey) >= self::MAX_FAILURES_PER_WINDOW) {
            session()->forget(['forgot_email', 'forgot_refno', 'forgot_step', 'forgot_identity_id', 'forgot_otp_attempts']);

            return response()->json([
                'message' => 'Too many incorrect attempts. Please try again later.',
                'attemptsRemaining' => 0,
                'maxAttempts' => self::MAX_OTP_ATTEMPTS,
            ], 429);
        }

        $start = microtime(true);
        $result = $this->passwordModel->sp_portal_forgot_password_validation([3, session()->get('forgot_email'), $validated['otp'], '', '', '']);
        $errNum = $result['num'] ?? 1;

        $this->authentication->sp_userAuditTrails(
            1,
            'Forgot Password -> OTP Verification',
            $errNum == 1 ? 'Warning' : 'Success',
            $errNum == 0 ? '' : ($result['msg'] ?? ''),
            $start
        );

        if ($errNum != 0) {
            $windowFailures = $this->windowHit($failKey);
            $attempts = (int) session()->get('forgot_otp_attempts', 0) + 1;
            $remaining = max(0, self::MAX_OTP_ATTEMPTS - $attempts);

            if ($remaining === 0 || $windowFailures >= self::MAX_FAILURES_PER_WINDOW) {
                session()->forget(['forgot_email', 'forgot_refno', 'forgot_step', 'forgot_identity_id', 'forgot_otp_attempts']);

                return response()->json([
                    'message' => 'Too many incorrect attempts. Please request a new code.',
                    'attemptsRemaining' => 0,
                    'maxAttempts' => self::MAX_OTP_ATTEMPTS,
                ], 429);
            }

            session()->put('forgot_otp_attempts', $attempts);

            return response()->json([
                'message' => $result['msg'] ?? 'Invalid OTP.',
                'attemptsRemaining' => $remaining,
                'maxAttempts' => self::MAX_OTP_ATTEMPTS,
            ], 422);
        }

        session()->forget('forgot_otp_attempts');
        $this->windowClear($failKey);
        session()->put('forgot_step', 'otp_verified');

        return response()->json(['success' => true]);
    }

    /**
     * Step 3: validate then save the new password (mirrors
     * changePass modes 4 and 5).
     */
    public function resetPassword(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'newPassword' => 'required|string',
            'confirmPassword' => 'required|string|same:newPassword',
        ]);

        if (!session()->get('forgot_email') || session()->get('forgot_step') !== 'otp_verified') {
            return response()->json(['message' => 'Please verify the OTP first.'], 422);
        }

        $this->switchToSessionDatabase();

        $email = session()->get('forgot_email');
        $newPassword = $validated['newPassword'];
        $start = microtime(true);

        // Mode 4 validates the new password; on success the SP returns
        // the resolved identityId in its message.
        $validation = $this->passwordModel->sp_portal_forgot_password_validation([4, $email, '', $newPassword, '', '']);
        $errNum = $validation['num'] ?? 1;

        $this->authentication->sp_userAuditTrails(
            1,
            'Forgot Password -> Passord Verification',
            $errNum == 1 ? 'Warning' : 'Success',
            $errNum == 0 ? '' : ($validation['msg'] ?? ''),
            $start
        );

        if ($errNum != 0) {
            return response()->json(['message' => $validation['msg'] ?? 'Password validation failed.'], 422);
        }

        $identityId = $validation['msg'] ?? '';

        if ($identityId === '') {
            return response()->json(['message' => 'Password validation failed.'], 422);
        }

        session()->put('forgot_identity_id', $identityId);

        $userPassword = $this->authentication->f_endecrypt($newPassword, 'e', $identityId);
        $result = $this->passwordModel->sp_portal_forgot_password_validation([5, $email, '', $newPassword, $newPassword, $userPassword]);

        if (($result['num'] ?? 1) != 0) {
            return response()->json(['message' => $result['msg'] ?? 'Failed to update password.'], 422);
        }

        $this->windowClear($this->throttleKey('codes', $email));
        $this->windowClear($this->throttleKey('failures', $email));
        session()->forget(['forgot_email', 'forgot_refno', 'forgot_step', 'forgot_identity_id', 'forgot_otp_attempts']);

        return response()->json(['success' => true, 'message' => 'Password updated successfully. Please sign in with your new password.']);
    }

    private function throttleKey(string $purpose, string $email): string
    {
        return 'forgot-password:' . $purpose . ':' . sha1(strtolower(session()->get('database', '') . '|' . strtolower($email)));
    }

    /**
     * Throttle counters live in the file cache store on purpose: the
     * default database store would follow the connection switch to the
     * company database (which has no cache table).
     */
    private function throttleStore(): \Illuminate\Contracts\Cache\Repository
    {
        return Cache::store('file');
    }

    private function windowCount(string $key): int
    {
        $value = $this->throttleStore()->get($key);

        if (!is_array($value) || ($value['expires'] ?? 0) <= now()->timestamp) {
            return 0;
        }

        return (int) $value['count'];
    }

    private function windowHit(string $key): int
    {
        $now = now()->timestamp;
        $value = $this->throttleStore()->get($key);

        if (!is_array($value) || ($value['expires'] ?? 0) <= $now) {
            $value = ['count' => 0, 'expires' => $now + self::WINDOW_SECONDS];
        }

        $value['count']++;
        $this->throttleStore()->put($key, $value, $value['expires'] - $now);

        return (int) $value['count'];
    }

    private function windowClear(string $key): void
    {
        $this->throttleStore()->forget($key);
    }

    private function switchToSessionDatabase(): void
    {
        $database = session()->get('database');

        if (!empty($database)) {
            DB::purge('mysql');
            config(['database.connections.mysql.database' => $database]);
            DB::reconnect('mysql');
        }
    }

    private function loadCompanyPasswordSettings(): void
    {
        $settings = $this->companyPassword->get_company_password_details();
        $settings['password'] = $this->authentication->f_endecrypt($settings['password'] ?? '', 'd', 'ftsi');
        session()->put('companyPasswordSettings', $settings);
    }
}
