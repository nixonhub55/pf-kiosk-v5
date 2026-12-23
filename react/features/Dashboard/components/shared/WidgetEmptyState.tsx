import { Center, Stack, Text, ThemeIcon } from '@mantine/core';
import { IconConfettiOff } from '@tabler/icons-react';

type WidgetEmptyStateProps = {
    title: string;
    description?: string;
    icon?: React.ReactNode;
    themeIconSize?: number;
    height?: number | string;
};

const WidgetEmptyState = ({ title, description, icon, height = '300', themeIconSize = 70 }: WidgetEmptyStateProps) => {
    return (
        <Center h={height} p="lg" m="auto">
            <Stack align="center" gap="xs">
                <ThemeIcon size={themeIconSize} radius="xl" variant="light" color="gray">
                    {icon ?? <IconConfettiOff size={35} stroke={1.5} />}
                </ThemeIcon>

                <Text fw={600} fz={18} ta="center">
                    {title}
                </Text>

                {description && (
                    <Text c="dimmed" ta="center">
                        {description}
                    </Text>
                )}
            </Stack>
        </Center>
    );
};

export default WidgetEmptyState;
