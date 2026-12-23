import { Checkbox, Group, Paper, Text } from '@mantine/core';

type PurposeOptionProps = {
    icon: React.ReactNode;
    label: string;
    description: string;
    checked: boolean;
    disabled?: boolean;
    onChange: () => void;
};

const PurposeOption = ({ icon, label, description, checked, disabled = false, onChange }: PurposeOptionProps) => {
    return (
        <Paper
            withBorder
            p="md"
            radius="md"
            className={`transition-colors ${disabled ? 'opacity-60' : 'cursor-pointer hover:bg-gray-50'} ${
                checked ? 'bg-gray-50' : ''
            }`}
            onClick={() => {
                if (!disabled) onChange();
            }}
        >
            <Group wrap="nowrap">
                <Checkbox
                    checked={checked}
                    disabled={disabled}
                    onChange={onChange}
                    onClick={(event) => event.stopPropagation()}
                />

                <Group gap="sm" wrap="nowrap">
                    {icon}

                    <div>
                        <Text fw={600} size="sm">
                            {label}
                        </Text>

                        <Text size="xs" c="dimmed">
                            {description}
                        </Text>
                    </div>
                </Group>
            </Group>
        </Paper>
    );
};

export default PurposeOption;
