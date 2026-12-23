import React from 'react';

import { Group, Stack, Text, ThemeIcon, Title, type TitleOrder } from '@mantine/core';

import { useThemeStore } from '@shared/store/theme.store';

type PageTitleProps = {
    title: string;
    subtitle?: string;
    icon?: React.ReactNode;
    order?: TitleOrder;
};

const PageTitle = ({ title, subtitle, icon, order = 2 }: PageTitleProps) => {
    const primaryColor = useThemeStore((s) => s.primaryColor);

    return (
        <Group align="center" gap="sm">
            {icon && (
                <ThemeIcon size={40} radius="md" variant="light">
                    {icon}
                </ThemeIcon>
            )}

            <Stack gap={0}>
                <Title c={primaryColor} order={order}>
                    {title}
                </Title>
                {subtitle && (
                    <Text size="sm" c="dimmed">
                        {subtitle}
                    </Text>
                )}
            </Stack>
        </Group>
    );
};

export default PageTitle;
