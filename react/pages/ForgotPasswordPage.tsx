import { useEffect, useState } from 'react';

import {
    Alert,
    Anchor,
    Badge,
    Button,
    Group,
    PasswordInput,
    PinInput,
    Select,
    Stack,
    Text,
    TextInput,
    Title,
} from '@mantine/core';
import { IconInfoCircle } from '@tabler/icons-react';
import { useLocation, useNavigate } from 'react-router-dom';

import { createOptions } from '@common/helpers';

import { requestForgotOtpService, resetForgotPasswordService, verifyForgotOtpService } from '@features/Auth/services';
import { useAuthStore } from '@features/Auth/store';

import PasswordRequirements from '@shared/components/feature/PasswordRequirements';

const OTP_LENGTH = 6;

/**
 * Forgot-password flow (mirrors Blade changePass): enter email ->
 * verify emailed OTP -> set a new password -> sign in.
 */
const ForgotPasswordPage = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const fetchDatabases = useAuthStore((s) => s.fetchDatabases);
    const databases = useAuthStore((s) => s.databases);

    const initialDatabase = ((location.state ?? {}) as { databaseHash?: string }).databaseHash ?? '';

    const [step, setStep] = useState<'email' | 'otp' | 'password' | 'done'>('email');
    const [database, setDatabase] = useState(initialDatabase);
    const [email, setEmail] = useState('');
    const [otp, setOtp] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [refno, setRefno] = useState('');
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);
    const [attemptsRemaining, setAttemptsRemaining] = useState<number | null>(null);
    const [maxAttempts, setMaxAttempts] = useState(5);

    const databaseOptions = Array.isArray(databases?.data)
        ? createOptions(databases.data, 'db_name', 'db_description')
        : [];

    const setLoadingUser = useAuthStore((s) => s.setLoadingUser);

    // Safety net: arriving here should never leave the full-page loader stuck.
    useEffect(() => {
        setLoadingUser(false);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
        fetchDatabases();
    }, [fetchDatabases]);

    useEffect(() => {
        if (!database && databases?.data?.length === 1) {
            setDatabase(databases.data[0].db_name);
        }
    }, [database, databases?.data]);

    const serverMessage = (error: any, fallback: string) =>
        error?.response?.data?.message ??
        error?.response?.data?.errors?.[Object.keys(error?.response?.data?.errors ?? {})[0]]?.[0] ??
        fallback;

    const handleEmailSubmit = async () => {
        if (!database) {
            setErrorMessage('Please select a database first.');
            return;
        }

        if (!email.trim()) {
            setErrorMessage('Please enter your email address.');
            return;
        }

        setLoading(true);
        setErrorMessage(null);

        try {
            const result = await requestForgotOtpService({ database, email: email.trim() });
            setRefno(result.refno ?? '');
            setAttemptsRemaining(result.attemptsRemaining ?? 5);
            setMaxAttempts(result.maxAttempts ?? 5);
            setStep('otp');
        } catch (error: any) {
            setErrorMessage(serverMessage(error, 'Failed to send OTP. Please try again.'));
        } finally {
            setLoading(false);
        }
    };

    const handleVerifyOtp = async (code: string) => {
        if (code.length !== OTP_LENGTH) return;

        setLoading(true);
        setErrorMessage(null);

        try {
            await verifyForgotOtpService({ otp: code });
            setStep('password');
        } catch (error: any) {
            const remaining = error?.response?.data?.attemptsRemaining;

            if (typeof remaining === 'number') {
                setAttemptsRemaining(remaining);
            }

            if (typeof error?.response?.data?.maxAttempts === 'number') {
                setMaxAttempts(error.response.data.maxAttempts);
            }

            setErrorMessage(serverMessage(error, 'Invalid OTP. Please try again.'));
            setOtp('');

            if (error?.response?.status === 429) {
                // Flow locked server-side; start over from the email step.
                setStep('email');
                setAttemptsRemaining(null);
            }
        } finally {
            setLoading(false);
        }
    };

    const handleReset = async () => {
        if (!newPassword) {
            setErrorMessage('Please enter a new password.');
            return;
        }

        if (newPassword !== confirmPassword) {
            setErrorMessage('Passwords do not match.');
            return;
        }

        setLoading(true);
        setErrorMessage(null);

        try {
            await resetForgotPasswordService({ newPassword, confirmPassword });
            setStep('done');
        } catch (error: any) {
            setErrorMessage(serverMessage(error, 'Failed to reset password. Please try again.'));
        } finally {
            setLoading(false);
        }
    };

    return (
        <section>
            <Stack gap="sm" mb="lg">
                <Title order={3}>Forgot Password</Title>
                <Text c="dimmed" size="sm">
                    {step === 'email' && 'Enter your registered email and we will send you a verification code.'}
                    {step === 'otp' && 'We sent a verification code to your email.'}
                    {step === 'password' && 'Verification complete. Set your new password below.'}
                    {step === 'done' && 'Your password has been updated successfully.'}
                </Text>
                {step === 'otp' && refno && (
                    <Badge color="blue" variant="light" w="fit-content">
                        Reference No.: {refno}
                    </Badge>
                )}
            </Stack>

            {errorMessage && (
                <Alert color="red" variant="light" mb="lg" icon={<IconInfoCircle />}>
                    {errorMessage}
                </Alert>
            )}

            {step === 'email' && (
                <Stack gap="md">
                    <Select
                        label="Database"
                        placeholder="Select database"
                        searchable
                        data={databaseOptions}
                        value={database || null}
                        onChange={(value) => setDatabase(value ?? '')}
                    />
                    <TextInput
                        label="Email Address"
                        placeholder="Enter your registered email"
                        value={email}
                        onChange={(e) => setEmail(e.currentTarget.value)}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter') handleEmailSubmit();
                        }}
                    />
                    <Button color="blue" loading={loading} disabled={loading} onClick={handleEmailSubmit} fullWidth>
                        Send Verification Code
                    </Button>
                </Stack>
            )}

            {step === 'otp' && (
                <Stack gap="md">
                    <Text size="sm">Enter the 6-digit code sent to your email.</Text>
                    <Group justify="center" gap="xl">
                        <PinInput
                            length={OTP_LENGTH}
                            type="number"
                            inputMode="numeric"
                            oneTimeCode
                            autoFocus
                            value={otp}
                            onChange={(value) => {
                                setOtp(value);
                                if (value.length === OTP_LENGTH) handleVerifyOtp(value);
                            }}
                            aria-labelledby="otp-label"
                            disabled={loading}
                            error={Boolean(errorMessage)}
                            size="lg"
                            gap="lg"
                            radius="sm"
                        />
                    </Group>
                    {attemptsRemaining !== null && (
                        <Text size="sm" c={attemptsRemaining <= 2 ? 'red' : 'dimmed'} ta="center">
                            {attemptsRemaining} of {maxAttempts} attempts remaining
                        </Text>
                    )}
                    <Group justify="space-between">
                        <Anchor
                            className="font-medium!"
                            size="sm"
                            onClick={() => {
                                setStep('email');
                                setErrorMessage(null);
                                setAttemptsRemaining(null);
                            }}
                        >
                            Use a different email
                        </Anchor>
                        <Anchor className="font-medium!" size="sm" onClick={() => navigate('/login')}>
                            Back to login
                        </Anchor>
                    </Group>
                    {loading && (
                        <Text size="sm" c="dimmed" ta="center">
                            Verifying…
                        </Text>
                    )}
                </Stack>
            )}

            {step === 'password' && (
                <Stack gap="md">
                    <PasswordInput
                        label="New Password"
                        placeholder="Enter new password"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.currentTarget.value)}
                    />
                    <PasswordInput
                        label="Confirm New Password"
                        placeholder="Confirm new password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.currentTarget.value)}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter') handleReset();
                        }}
                    />
                    <PasswordRequirements password={newPassword} />
                    <Button color="blue" loading={loading} disabled={loading} onClick={handleReset} fullWidth>
                        Reset Password
                    </Button>
                </Stack>
            )}

            {step === 'done' && (
                <Stack gap="md">
                    <Alert color="green" variant="light" icon={<IconInfoCircle />}>
                        Password updated successfully. Please sign in with your new password.
                    </Alert>
                    <Button color="blue" onClick={() => navigate('/login')} fullWidth>
                        Back to Login
                    </Button>
                </Stack>
            )}

            {step !== 'done' && step !== 'otp' && (
                <Group justify="flex-start" mt="lg">
                    <Anchor className="font-medium!" size="sm" onClick={() => navigate('/login')}>
                        Back to login
                    </Anchor>
                </Group>
            )}
        </section>
    );
};

export default ForgotPasswordPage;
