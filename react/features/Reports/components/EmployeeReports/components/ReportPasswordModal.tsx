import { useEffect, useState } from 'react';

import { Alert, Button, Group, Modal, PasswordInput, Stack, Text } from '@mantine/core';
import { IconInfoCircle } from '@tabler/icons-react';

import { getReportApiErrorMessage } from '../services';

type ReportPasswordModalProps = {
    opened: boolean;
    onClose: () => void;
    onSubmit: (password: string) => Promise<void>;
    /** Description of the selected record shown above the password field. */
    recordLabel?: string;
};

/**
 * Re-enter-password step used by the payslip and 13th month payslip reports.
 * The modal stays open on failure so the user can retry.
 */
const ReportPasswordModal = ({ opened, onClose, onSubmit, recordLabel }: ReportPasswordModalProps) => {
    const [password, setPassword] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        if (opened) {
            setPassword('');
            setError(null);
            setSubmitting(false);
        }
    }, [opened]);

    const handleSubmit = async () => {
        if (!password.trim()) {
            setError('Please enter your password.');
            return;
        }

        setSubmitting(true);
        setError(null);

        try {
            await onSubmit(password);
        } catch (submitError) {
            setError(getReportApiErrorMessage(submitError));
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <Modal
            opened={opened}
            onClose={onClose}
            title="Enter your password"
            centered
            closeOnClickOutside={!submitting}
            closeOnEscape={!submitting}
        >
            <Stack gap="md">
                {recordLabel && (
                    <Text size="sm" c="dimmed">
                        {recordLabel}
                    </Text>
                )}

                <PasswordInput
                    label="Password"
                    placeholder="Enter your password"
                    data-autofocus
                    value={password}
                    onChange={(event) => setPassword(event.currentTarget.value)}
                    onKeyDown={(event) => {
                        if (event.key === 'Enter') {
                            event.preventDefault();
                            handleSubmit();
                        }
                    }}
                />

                {error && (
                    <Alert variant="light" color="red" icon={<IconInfoCircle size={16} />}>
                        {error}
                    </Alert>
                )}

                <Group justify="flex-end">
                    <Button variant="default" onClick={onClose} disabled={submitting}>
                        Cancel
                    </Button>
                    <Button onClick={handleSubmit} loading={submitting}>
                        Generate
                    </Button>
                </Group>
            </Stack>
        </Modal>
    );
};

export default ReportPasswordModal;
