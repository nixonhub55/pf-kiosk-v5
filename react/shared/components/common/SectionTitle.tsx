import { Stack, Text, Title, type TitleOrder } from '@mantine/core';

import { useThemeStore } from '@shared/store/theme.store';

type SectionTitleProps = {
    title: string;
    subtitle?: string;
    order?: TitleOrder;
    mb?: string | number;
    xs?: boolean;
};

const SectionTitle = ({ title, subtitle, order = 4, mb = 'md', xs = false }: SectionTitleProps) => {
    const primaryColor = useThemeStore((s) => s.primaryColor);

    return (
        <Stack gap={0} mb={mb}>
            <Title c={primaryColor} order={order}>
                {title}
            </Title>
            {subtitle && (
                <Text size={xs ? 'xs' : 'sm'} c="dimmed">
                    {subtitle}
                </Text>
            )}
        </Stack>
    );
};

export default SectionTitle;
