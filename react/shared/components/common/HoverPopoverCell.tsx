import { useRef } from 'react';

import { Box, Popover, Stack } from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';

type Props = {
    label: React.ReactNode;
    children: React.ReactNode;
};

export const HoverPopoverCell = ({ label, children }: Props) => {
    const [opened, { open, close }] = useDisclosure(false);
    const timeout = useRef<any>(null);

    const handleOpen = () => {
        if (timeout.current) clearTimeout(timeout.current);
        open();
    };

    const handleClose = () => {
        timeout.current = setTimeout(() => close(), 120);
    };

    return (
        <Popover position="bottom-end" withArrow shadow="md" opened={opened}>
            <Popover.Target>
                <Box onMouseEnter={handleOpen} onMouseLeave={handleClose} className="inline-flex items-center w-max">
                    <span className="cursor-pointer underline decoration-dotted decoration-blue-500 text-xs animate-pulse">
                        {label}
                    </span>
                </Box>
            </Popover.Target>

            <Popover.Dropdown onMouseEnter={handleOpen} onMouseLeave={handleClose}>
                <Stack gap={4}>{children}</Stack>
            </Popover.Dropdown>
        </Popover>
    );
};
