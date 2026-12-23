import { Paper, Radio, Text } from '@mantine/core';

type CertificateRadioOptionProps = {
    value: string;
    label: string;
    description: string;
};

const CertificateRadioOption = ({ value, label, description }: CertificateRadioOptionProps) => {
    return (
        <Paper withBorder p="md" radius="md" className="cursor-pointer transition-colors hover:bg-gray-50">
            <Radio
                value={value}
                label={
                    <div>
                        <Text fw={600} size="sm">
                            {label}
                        </Text>

                        <Text size="xs" c="dimmed">
                            {description}
                        </Text>
                    </div>
                }
            />
        </Paper>
    );
};

export default CertificateRadioOption;
