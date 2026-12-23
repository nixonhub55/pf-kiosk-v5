import { Text } from '@mantine/core';

import { useThemeStore } from '@shared/store/theme.store';
type HighligtedProps = {
    text: string;
};

const HighligtedText = ({ text }: HighligtedProps) => {
    const primaryColor = useThemeStore((s) => s.primaryColor);

    return (
        <Text c={primaryColor} size="xs" className="inline" fw={700}>
            {' '}
            "{text}"{' '}
        </Text>
    );
};

export default HighligtedText;
