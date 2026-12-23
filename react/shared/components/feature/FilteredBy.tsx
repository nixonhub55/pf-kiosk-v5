import { Badge, Group, Text } from '@mantine/core';

import { THEME_COLORS } from '@common/constants';

type FilteredByProps<T> = {
    filterLabel?: string;
    filters: T;
    total: number;
    totalLabel?: string;
};

const FilteredBy = <T extends Record<string, any>>({
    filterLabel = 'Filtered by',
    filters,
    total,
    totalLabel = 'records',
}: FilteredByProps<T>) => {
    const entries = Object.entries(filters).filter(
        ([, value]) => value !== '' && value !== null && value !== undefined
    );

    if (!entries.length) {
        return null;
    }

    return (
        <Group justify="space-between" mb="lg">
            <Group gap="xs">
                <Text size="xs" c="dimmed">
                    {filterLabel}:
                </Text>

                {entries.map(([key, value], index) => (
                    <Badge key={key} variant="light" color={THEME_COLORS[index % THEME_COLORS.length].color}>
                        {String(value)}
                    </Badge>
                ))}
            </Group>

            <Group gap="xs">
                <Text size="xs" c="dimmed">
                    Total of
                </Text>

                <Badge variant="light">{total}</Badge>

                <Text size="xs" c="dimmed">
                    {totalLabel}
                </Text>
            </Group>
        </Group>
    );
};

export default FilteredBy;
