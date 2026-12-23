import { Alert, Group, Stack, Text } from '@mantine/core';
import { IconCircleCheckFilled } from '@tabler/icons-react';

export interface PasswordRequirementsState {
    minLength: boolean;
    lowercase: boolean;
    uppercase: boolean;
    digit: boolean;
    special: boolean;
}

export const getPasswordRequirements = (password: string, minLength = 8): PasswordRequirementsState => ({
    minLength: password.length >= minLength,
    lowercase: /[a-z]/.test(password),
    uppercase: /[A-Z]/.test(password),
    digit: /\d/.test(password),
    special: /[^A-Za-z0-9\s]/.test(password),
});

export const isPasswordValid = (password: string, minLength = 8): boolean =>
    Object.values(getPasswordRequirements(password, minLength)).every(Boolean);

const PasswordRequirements = ({ password, minLength = 8 }: { password: string; minLength?: number }) => {
    const requirements = getPasswordRequirements(password, minLength);

    const items = [
        { key: 'minLength', label: `At least ${minLength} characters`, valid: requirements.minLength },
        { key: 'lowercase', label: 'At least one lowercase letter (a–z)', valid: requirements.lowercase },
        { key: 'uppercase', label: 'At least one uppercase letter (A–Z)', valid: requirements.uppercase },
        { key: 'digit', label: 'At least one digit (0–9)', valid: requirements.digit },
        {
            key: 'special',
            label: 'At least one symbol or special character (e.g., !, @, #, $, %)',
            valid: requirements.special,
        },
    ];

    return (
        <Alert variant="outline" color="gray" style={{ borderStyle: 'dashed' }} p="md">
            <Stack gap={6}>
                {items.map(({ key, label, valid }) => (
                    <Group key={key} gap="xs" wrap="nowrap">
                        <IconCircleCheckFilled size={16} color={valid ? 'green' : 'gray'} />
                        <Text size="xs" c={valid ? 'green' : 'dimmed'}>
                            {label}
                        </Text>
                    </Group>
                ))}
            </Stack>
        </Alert>
    );
};

export default PasswordRequirements;
