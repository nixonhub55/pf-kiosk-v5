import { ActionIcon, Badge, Box, Button } from '@mantine/core';
import { IconFilterCog } from '@tabler/icons-react';

import { useBreakpoint } from '@shared/hooks/useBreakpoint';

interface ResponsiveTableTriggerFilterProps {
    label: string;
    breakpoint?: number;
    filterCounts?: number;
}

const ResponsiveTableTriggerFilter = ({
    label,
    breakpoint = 950,
    filterCounts = 0,
}: ResponsiveTableTriggerFilterProps) => {
    if (useBreakpoint(breakpoint)) {
        return (
            <Button variant="white" leftSection={<IconFilterCog size={18} />}>
                {label}

                {filterCounts > 0 && <Badge ml="xs">{filterCounts}</Badge>}
            </Button>
        );
    }

    return (
        <Box className="relative">
            <ActionIcon variant="light" aria-label={label}>
                <IconFilterCog size={18} />
            </ActionIcon>
            {filterCounts > 0 && (
                <Badge size="xs" circle pos="absolute" top={-4} right={-4}>
                    {filterCounts}
                </Badge>
            )}
        </Box>
    );
};

export default ResponsiveTableTriggerFilter;
