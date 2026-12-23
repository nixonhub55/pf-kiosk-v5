import { useEffect, useMemo, useState } from 'react';

import { Button, Group, TextInput, Tooltip } from '@mantine/core';
import { IconArrowRight, IconLock, IconSearch } from '@tabler/icons-react';
import toast from 'react-hot-toast';

import { createTableResource } from '@common/helpers';

import OffsetApprovalDetailsModal from '@features/ForApproval/components/Offset/components/OffsetApprovalDetailsModal';
import { useOffsetApprovalStore } from '@features/ForApproval/components/Offset/store';
import type { ApprovalOffsetRow } from '@features/ForApproval/components/Offset/types';

import BulkApprovalTable from '@features/ForApproval/components/BulkApprovalTable';
import TableRefreshControl from '@shared/components/common/TableRefreshControl';
import { useBreakpoint } from '@shared/hooks/useBreakpoint';

const resource = createTableResource('Application');

const PendingOffsetApplicationTable = () => {
    const isNarrow = useBreakpoint(550);

    const pending = useOffsetApprovalStore((s) => s.pending);
    const pendingFetched = useOffsetApprovalStore((s) => s.pending.fetched);
    const pendingUpdatedAt = useOffsetApprovalStore((s) => s.pendingUpdatedAt);
    const fetchPending = useOffsetApprovalStore((s) => s.fetchPending);

    const [search, setSearch] = useState('');
    const [selected, setSelected] = useState<ApprovalOffsetRow | null>(null);

    useEffect(() => {
        if (pendingFetched) return;
        fetchPending().catch(() => toast.error('Failed to load pending offset approvals.'));
    }, [pendingFetched, fetchPending]);

    const filteredData = useMemo(() => {
        if (!search) return pending.data;

        const term = search.toLowerCase();
        return pending.data.filter((row) =>
            [row.osAppNo, row.osAppDate, row.osID, row.osName, row.osCosCenter, row.department, row.osDate, row.osReference, row.osReason].some(
                (value) => String(value ?? '').toLowerCase().includes(term)
            )
        );
    }, [search, pending.data]);

    const handleRefresh = () =>
        fetchPending().catch(() => toast.error('Failed to load pending offset approvals.'));

    const columns = [
        {
            key: 'osAppNo',
            label: 'App #',
            render: (row: ApprovalOffsetRow) => (
                <Group gap={6} wrap="nowrap">
                    <span>{row.osAppNo}</span>
                    {Number(row.approverLocked ?? 0) === 1 && (
                        <Tooltip label="Payroll locked">
                            <IconLock size={14} />
                        </Tooltip>
                    )}
                </Group>
            ),
        },
        { key: 'osAppDate', label: 'App Date' },
        { key: 'osID', label: 'Employee ID' },
        { key: 'osName', label: 'Employee Name' },
        { key: 'osCosCenter', label: 'Cost Center' },
        { key: 'department', label: 'Department' },
        { key: 'osDate', label: 'Date' },
        { key: 'osReference', label: 'Reference' },
        { key: 'osReason', label: 'Reason' },
        {
            key: 'actions',
            label: 'Actions',
            render: (row: ApprovalOffsetRow) => (
                <Button
                    variant="filled"
                    size="xs"
                    onClick={() => setSelected(row)}
                    rightSection={<IconArrowRight size={16} />}
                >
                    View
                </Button>
            ),
        },
    ];

    return (
        <>
            <Group my={{ base: 'md', sm: 'lg' }} justify="space-between" wrap="nowrap" gap="xs">
                <Group wrap="nowrap" className={isNarrow ? 'w-auto' : 'w-full'}>
                    <TextInput
                        placeholder={`Search ${resource.lower}...`}
                        leftSection={<IconSearch size={16} />}
                        value={search}
                        onChange={(event) => setSearch(event.currentTarget.value)}
                        className="flex-1 w-full"
                    />
                </Group>

                <TableRefreshControl
                    lastUpdated={pendingUpdatedAt}
                    loading={pending.fetching}
                    onRefresh={handleRefresh}
                />
            </Group>

            <BulkApprovalTable data={filteredData} columns={columns} loading={pending.fetching} queue="offset" onComplete={handleRefresh} />

            <OffsetApprovalDetailsModal
                opened={selected !== null}
                encId={selected?.enc_id ?? null}
                locked={Number(selected?.approverLocked ?? 0) === 1}
                allowAction
                onClose={() => setSelected(null)}
                onActionComplete={handleRefresh}
            />
        </>
    );
};

export default PendingOffsetApplicationTable;
