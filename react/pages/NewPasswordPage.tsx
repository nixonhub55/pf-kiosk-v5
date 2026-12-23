import { useEffect, useState } from 'react';

import { Alert, Anchor, Button, PasswordInput, Stack, Text, Title } from '@mantine/core';
import { useForm } from '@mantine/form';
import { IconInfoCircle } from '@tabler/icons-react';
import { zod4Resolver } from 'mantine-form-zod-resolver';
import toast from 'react-hot-toast';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';

import { NewPasswordSchema } from '@common/validation';

import { useLogin } from '@features/Auth/hooks/useLogin';
import { validateNewPasswordService } from '@features/Auth/services';
import { useAuthStore } from '@features/Auth/store';

import PasswordRequirements from '@shared/components/feature/PasswordRequirements';

interface NewPasswordFormValues {
    newPassword: string;
    confirmPassword: string;
}

const NewPasswordPage = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const [searchParams] = useSearchParams();
    const [loading, setLoading] = useState(false);
    const [serverMessage, setServerMessage] = useState<string | null>(null);
    const [updated, setUpdated] = useState(false);
    const { login } = useLogin();
    const setLoadingUser = useAuthStore((s) => s.setLoadingUser);

    // Safety net: arriving here from login (or a refresh) should never
    // leave the full-page loader stuck on.
    useEffect(() => {
        setLoadingUser(false);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const state = (location.state ?? {}) as { username?: string; passwordStatus?: string; databaseHash?: string };
    // Router state is lost on refresh; sessionStorage keeps username/database
    // (the SP call needs the database selected at login) for this tab session.
    const stored = (() => {
        try {
            return JSON.parse(sessionStorage.getItem('new-password-handoff') ?? '{}');
        } catch {
            return {};
        }
    })();
    const username = state.username ?? searchParams.get('username') ?? stored.username ?? '';
    const database = state.databaseHash ?? searchParams.get('databaseHash') ?? stored.databaseHash ?? '';
    const passwordStatus = state.passwordStatus ?? searchParams.get('passwordStatus') ?? stored.passwordStatus ?? '';
    const isExpired = passwordStatus === 'expired';

    useEffect(() => {
        if (username || database) {
            sessionStorage.setItem(
                'new-password-handoff',
                JSON.stringify({ username, databaseHash: database, passwordStatus })
            );
        }
    }, [username, database, passwordStatus]);

    const form = useForm<NewPasswordFormValues>({
        initialValues: {
            newPassword: '',
            confirmPassword: '',
        },
        validate: zod4Resolver(NewPasswordSchema),
    });

    const handleSubmit = async (values: NewPasswordFormValues) => {
        if (!username) {
            setServerMessage('Your session has expired. Please log in again.');
            return;
        }

        setLoading(true);
        setServerMessage(null);

        try {
            const result = await validateNewPasswordService({
                nPass: values.newPassword,
                cPass: values.confirmPassword,
            });

            if (result.num !== 0) {
                setServerMessage(result.msg);
                return;
            }

            // Password changed: log in automatically with the new password
            // instead of sending the user back to the login form. This goes
            // through the normal login flow, so expiry/lockout/MFA checks
            // still apply server-side.
            sessionStorage.removeItem('new-password-handoff');
            form.reset();

            try {
                const authResult: any = await login({
                    username,
                    password: values.newPassword,
                    databaseHash: database,
                });

                if (authResult.requires_password_change) {
                    // Backend still wants a change (e.g. status not flipped):
                    // don't loop automatically, fall back to manual login.
                    setUpdated(true);
                    setLoadingUser(false);
                    return;
                }

                if (authResult.requires_mfa) {
                    navigate('/login/mfa', {
                        state: {
                            username,
                            databaseHash: database,
                            refno: authResult.refno,
                            emailAddress: authResult.emailAddress,
                        },
                    });
                    setLoadingUser(false);
                    return;
                }

                toast.success(result.msg || 'Password updated successfully');
                navigate('/user/dashboard');
                setLoadingUser(false);
            } catch {
                // Password was updated but automatic login failed; let the
                // user sign in manually with the new password.
                setUpdated(true);
                setLoadingUser(false);
            }
        } catch (error: any) {
            setServerMessage(error?.message || 'Failed to update password. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <section>
            <Stack gap="sm" mb="lg">
                <Title order={3}>Hello, Again</Title>
                <Text c="dimmed" size="sm">
                    Set a new password to continue to the employee kiosk.
                </Text>
            </Stack>

            {serverMessage && (
                <Alert color="red" variant="light" mb="lg">
                    {serverMessage}
                </Alert>
            )}

            {updated ? (
                <Stack gap="md">
                    <Alert color="yellow" variant="light" icon={<IconInfoCircle />}>
                        Your password has been updated. Please log in with your new password.
                    </Alert>
                    <Button color="blue" size="md" fullWidth onClick={() => navigate('/login')}>
                        Back to login
                    </Button>
                </Stack>
            ) : (
                <>
                    <Alert color="yellow" variant="light" mb="lg">
                        {isExpired
                            ? 'Your password has expired. Please update your password.'
                            : 'The user must change their password before first login.'}
                    </Alert>

                    <form onSubmit={form.onSubmit(handleSubmit)} className="space-y-5">
                        <PasswordInput
                            label="New Password"
                            placeholder="Enter new password"
                            size="md"
                            autoComplete="off"
                            styles={{
                                label: { fontSize: 14, color: 'gray' },
                            }}
                            {...form.getInputProps('newPassword')}
                        />
                        <PasswordRequirements password={form.values.newPassword ?? ''} />
                        <PasswordInput
                            label="Confirm Password"
                            placeholder="Confirm new password"
                            size="md"
                            autoComplete="off"
                            styles={{
                                label: { fontSize: 14, color: 'gray' },
                            }}
                            {...form.getInputProps('confirmPassword')}
                        />

                        <Button color="blue" type="submit" loading={loading} size="md" fullWidth>
                            Change Password
                        </Button>
                    </form>
                </>
            )}

            <Stack align="center" mt="lg">
                <Anchor size="sm" onClick={() => navigate('/login')}>
                    Login other account
                </Anchor>
            </Stack>
        </section>
    );
};

export default NewPasswordPage;
