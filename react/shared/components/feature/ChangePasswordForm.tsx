import React, { useState } from 'react';

import { Alert, Button, Group, PasswordInput, Stack } from '@mantine/core';
import { useForm } from '@mantine/form';
import { IconCheckFilled, IconInfoCircle, IconX } from '@tabler/icons-react';

import { changePasswordService } from '@features/Auth/services';
import { useAuthStore } from '@features/Auth/store';

import PasswordRequirements from '@shared/components/feature/PasswordRequirements';

interface ChangePasswordFormProps {
    onClose: () => void;
}

interface FormValues {
    currentPassword: string;
    newPassword: string;
    confirmPassword: string;
}

const ChangePasswordForm: React.FC<ChangePasswordFormProps> = ({ onClose }) => {
    const logout = useAuthStore((s) => s.logout);
    const [loading, setLoading] = useState(false);
    const [serverError, setServerError] = useState<string | null>(null);

    const form = useForm<FormValues>({
        initialValues: {
            currentPassword: '',
            newPassword: '',
            confirmPassword: '',
        },
        validate: {
            currentPassword: (value) => (value.trim() ? null : 'Current password is required'),
            newPassword: (value) => (value.length >= 8 ? null : 'New password must be at least 8 characters'),
            confirmPassword: (value, values) => (value === values.newPassword ? null : 'Passwords do not match'),
        },
    });

    const handleSubmit = async (values: FormValues) => {
        setLoading(true);
        setServerError(null);

        try {
            await changePasswordService({
                currentPassword: values.currentPassword,
                newPassword: values.newPassword,
                newPassword2: values.confirmPassword,
            });

            // Server invalidated the session; sign out locally too.
            logout();
        } catch (error: any) {
            const errors = error?.response?.data?.errors as Record<string, string[]> | undefined;

            if (errors) {
                Object.entries(errors).forEach(([field, messages]) => {
                    const formField = field === 'newPassword2' ? 'confirmPassword' : field;
                    form.setFieldError(formField as keyof FormValues, messages?.[0]);
                });
            }

            setServerError(error?.response?.data?.message ?? 'Failed to change password. Please try again.');
            setLoading(false);
        }
    };

    return (
        <form onSubmit={form.onSubmit(handleSubmit)}>
            <Alert mb="md" variant="light" color="yellow" title="Session Notice" icon={<IconInfoCircle />}>
                After your password is changed successfully, you will be automatically logged out and will need to sign
                in again using your new password.
            </Alert>

            {serverError && (
                <Alert mb="md" variant="light" color="red">
                    {serverError}
                </Alert>
            )}

            <Stack gap="sm">
                <PasswordInput
                    label="Current Password"
                    placeholder="Enter current password"
                    autoComplete="off"
                    {...form.getInputProps('currentPassword')}
                />

                <PasswordInput
                    label="New Password"
                    placeholder="Enter new password"
                    autoComplete="off"
                    {...form.getInputProps('newPassword')}
                />

                <PasswordRequirements password={form.values.newPassword ?? ''} />

                <PasswordInput
                    label="Confirm Password"
                    placeholder="Confirm new password"
                    autoComplete="off"
                    {...form.getInputProps('confirmPassword')}
                />
            </Stack>

            <Group mt="lg" grow>
                <Button variant="default" onClick={onClose} rightSection={<IconX size={16} />}>
                    Cancel
                </Button>

                <Button type="submit" loading={loading} disabled={loading} rightSection={<IconCheckFilled size={16} />}>
                    Change Password
                </Button>
            </Group>
        </form>
    );
};

export default ChangePasswordForm;
