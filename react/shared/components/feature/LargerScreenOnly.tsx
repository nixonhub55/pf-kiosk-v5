import { Stack, Text, ThemeIcon } from '@mantine/core';
import { IconDeviceDesktop } from '@tabler/icons-react';

import { useBreakpoint } from '@shared/hooks/useBreakpoint';

interface LargerScreenOnlyProps {
    children: React.ReactNode;
    title?: string;
    description?: string;
    max?: number;
}

const LargerScreenOnly = ({ children, max = 950 }: LargerScreenOnlyProps) => {
    const isSmallScreen = useBreakpoint(0, max);

    if (isSmallScreen) {
        return (
            <Stack align="center" justify="center" py="xl" px="md">
                <ThemeIcon size={48} radius="xl" variant="light">
                    <IconDeviceDesktop size={26} />
                </ThemeIcon>

                <Stack gap={4} align="center">
                    <Text fw={600} ta="center">
                        Larger screen required
                    </Text>

                    <Text c="dimmed" size="sm" ta="center" maw={440}>
                        This view is optimized and recommended for larger screens. Please use a laptop, desktop, or
                        larger-screen device to continue.
                    </Text>
                </Stack>
            </Stack>
        );
    }

    return children;
};

export default LargerScreenOnly;
