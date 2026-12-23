import { ActionIcon, Group, Text } from '@mantine/core';
import { IconRefresh } from '@tabler/icons-react';

type TableRefreshControlProps = {
    /** Epoch ms of the last successful fetch, or null if never fetched. */
    lastUpdated: number | null;
    onRefresh: () => void;
    loading?: boolean;
};

/**
 * Standard toolbar refresh control for cached tables: shown on the right
 * side of the table toolbar, before any action buttons. Clicking it
 * force-refetches the data (bypassing the fetched-cache guard).
 */
const TableRefreshControl = ({ lastUpdated, onRefresh, loading = false }: TableRefreshControlProps) => {
    const formatted = lastUpdated
        ? new Date(lastUpdated).toLocaleString('en-US', {
              month: 'short',
              day: 'numeric',
              year: 'numeric',
              hour: 'numeric',
              minute: '2-digit',
              second: '2-digit',
          })
        : '—';

    return (
        <Group gap="xs" wrap="nowrap">
            <Text size="xs" c="dimmed" style={{ whiteSpace: 'nowrap' }}>
                Last updated: {formatted}
            </Text>
            <ActionIcon variant="white" aria-label="Refresh" loading={loading} disabled={loading} onClick={onRefresh}>
                <IconRefresh size={20} />
            </ActionIcon>
        </Group>
    );
};

export default TableRefreshControl;
