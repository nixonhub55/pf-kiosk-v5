import { useEffect, useRef, useState } from 'react';

import { Alert, Anchor, Button, Group, PinInput, Stack, Text, Title } from '@mantine/core';
import { IconInfoCircle } from '@tabler/icons-react';
import { omit } from 'lodash';
import toast from 'react-hot-toast';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';

import { gotoDashboardService, resendMfaService, verifyMfaService } from '@features/Auth/services';
import { useAuthStore } from '@features/Auth/store';

interface MfaHandoff {
    username?: string;
    databaseHash?: string;
    refno?: string;
    emailAddress?: string;
}

const HANDOFF_KEY = 'mfa-handoff';
const OTP_LENGTH = 6;
const COUNTDOWN_SECONDS = 59;

const MfaPage = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const [searchParams] = useSearchParams();
    const setAuth = useAuthStore((s) => s.setAuth);
    const setLoadingUser = useAuthStore((s) => s.setLoadingUser);

    const [otp, setOtp] = useState('');
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [verifying, setVerifying] = useState(false);
    const [resending, setResending] = useState(false);
    const [secondsLeft, setSecondsLeft] = useState(COUNTDOWN_SECONDS);
    const submittingRef = useRef(false);

    // Router state can be lost on refresh; sessionStorage keeps the handoff
    // (username/database/refno) for this tab session, like the new-password page.
    const stored: MfaHandoff = (() => {
        try {
            return JSON.parse(sessionStorage.getItem(HANDOFF_KEY) ?? '{}');
        } catch {
            return {};
        }
    })();
    const state = (location.state ?? {}) as MfaHandoff;

    const username = state.username ?? searchParams.get('username') ?? stored.username ?? '';
    const database = state.databaseHash ?? searchParams.get('databaseHash') ?? stored.databaseHash ?? '';
    const [refno, setRefno] = useState(state.refno ?? searchParams.get('refno') ?? stored.refno ?? '');
    const [emailAddress, setEmailAddress] = useState(
        state.emailAddress ?? searchParams.get('emailAddress') ?? stored.emailAddress ?? ''
    );

    useEffect(() => {
        if (username || database || refno || emailAddress) {
            sessionStorage.setItem(
                HANDOFF_KEY,
                JSON.stringify({ username, databaseHash: database, refno, emailAddress })
            );
        }
    }, [username, database, refno, emailAddress]);

    // Safety net: arriving here should never leave the full-page loader stuck.
    useEffect(() => {
        setLoadingUser(false);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // Countdown display, mirroring the legacy login page's timer.
    useEffect(() => {
        if (secondsLeft <= 0) return;
        const timer = setInterval(() => setSecondsLeft((s) => Math.max(0, s - 1)), 1000);
        return () => clearInterval(timer);
    }, [secondsLeft]);

    const verify = async (code: string) => {
        if (submittingRef.current || code.length !== OTP_LENGTH) return;
        submittingRef.current = true;
        setVerifying(true);
        setErrorMessage(null);

        try {
            const result = await verifyMfaService({ otp: code });

            if (result.otpResult.num !== 0) {
                setErrorMessage(result.otpResult.msg);
                setOtp('');
                return;
            }

            sessionStorage.removeItem(HANDOFF_KEY);

            const user = await gotoDashboardService();

            if ((user as any)?.success === false) {
                setErrorMessage('Login failed. Please sign in again.');
                return;
            }

            // Sets authChecked=false, so AuthGate shows the full loader while
            // it fetches/validates user info, then reveals the dashboard.
            setAuth({
                user: {
                    ...omit(user, ['database']),
                    username: user.username ?? username,
                    databaseHash: database,
                    databaseName: user.database ?? database,
                },
            });

            sessionStorage.removeItem(HANDOFF_KEY);
            toast.success('Login Successful');
            navigate('/user/dashboard');
        } catch (error: any) {
            setErrorMessage(error?.message || 'Verification failed. Please try again.');
            setOtp('');
        } finally {
            setVerifying(false);
            submittingRef.current = false;
        }
    };

    const handleResend = async () => {
        setResending(true);
        setErrorMessage(null);

        try {
            const result = await resendMfaService();
            setRefno(result.refno ?? '');
            setEmailAddress(result.emailAddress ?? '');
            setOtp('');
            setSecondsLeft(COUNTDOWN_SECONDS);
            toast.success('A new OTP has been sent to your email');
        } catch (error: any) {
            setErrorMessage(error?.message || 'Failed to resend OTP. Please try again.');
        } finally {
            setResending(false);
        }
    };

    return (
        <section>
            <Stack gap="sm" mb="lg">
                <Title order={3}>OTP Verification</Title>
                <Text c="dimmed" size="sm">
                    Please enter the OTP (One-Time Password) sent to your registered{' '}
                    {emailAddress ? (
                        <Text span underline>
                            {emailAddress}
                        </Text>
                    ) : (
                        'email'
                    )}{' '}
                    to complete your verification
                    {refno && (
                        <>
                            {' '}
                            with reference no.:{' '}
                            <Text span c="red" size="xs">
                                {refno}
                            </Text>
                        </>
                    )}
                </Text>
            </Stack>

            {!username ? (
                <Stack gap="md">
                    <Alert color="red" variant="light" icon={<IconInfoCircle />}>
                        Your session has expired. Please log in again.
                    </Alert>
                    <Button color="blue" size="md" fullWidth onClick={() => navigate('/login')}>
                        Back to login
                    </Button>
                </Stack>
            ) : (
                <>
                    {errorMessage && (
                        <Alert color="red" variant="light" mb="lg">
                            {errorMessage}
                        </Alert>
                    )}

                    <Stack gap="md" align="center">
                        <PinInput
                            length={OTP_LENGTH}
                            type="number"
                            value={otp}
                            onChange={(value) => {
                                setOtp(value);
                                if (errorMessage) setErrorMessage(null);
                            }}
                            onComplete={(value) => verify(value)}
                            disabled={verifying}
                            error={!!errorMessage}
                            autoFocus
                            aria-label="One-time password"
                        />
                        <Text size="sm" c="dimmed">
                            Remaining time: <b>{secondsLeft}s</b>
                        </Text>
                        <Button
                            color="blue"
                            size="md"
                            fullWidth
                            loading={verifying}
                            disabled={otp.length !== OTP_LENGTH}
                            onClick={() => verify(otp)}
                        >
                            Verify
                        </Button>
                    </Stack>

                    <Group justify="center" mt="lg">
                        <Text size="sm">Didn&apos;t get the code?</Text>
                        <Anchor size="sm" onClick={handleResend} style={{ opacity: resending ? 0.5 : 1 }}>
                            {resending ? 'Sending...' : 'Resend'}
                        </Anchor>
                    </Group>

                    <Stack align="center" mt="md">
                        <Anchor className="font-medium!" size="sm" onClick={() => navigate('/login')}>
                            Back to login
                        </Anchor>
                    </Stack>
                </>
            )}
        </section>
    );
};

export default MfaPage;
