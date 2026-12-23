import { useEffect, useMemo, useState } from 'react';

import { Button, Group, TextInput, Tooltip } from '@mantine/core';
import { IconArrowRight, IconLock, IconSearch } from '@tabler/icons-react';
import toast from 'react-hot-toast';

import { createTableResource } from '@common/helpers';

import TimeAdjustmentApprovalDetailsModal from '@features/ForApproval/components/TimeAdjustment/components/TimeAdjustmentApprovalDetailsModal';
import { useTimeAdjustmentApprovalStore } from '@features/ForApproval/components/TimeAdjustment/store';
import type { ApprovalTimeAdjustmentRow } from '@features/ForApproval/components/TimeAdjustment/types';

import BulkApprovalTable from '@features/ForApproval/components/BulkApprovalTable';
import TableRefreshControl from '@shared/components/common/TableRefreshControl';
import { useBreakpoint } from '@shared/hooks/useBreakpoint';

const resource = createTableResource('Application');

const PendingTimeAdjustmentApplicationTable = () => {
    const isNarrow = useBreakpoint(550);

    const pending = useTimeAdjustmentApprovalStore((s) => s.pending);
    const pendingFetched = useTimeAdjustmentApprovalStore((s) => s.pending.fetched);
    const pendingUpdatedAt = useTimeAdjustmentApprovalStore((s) => s.pendingUpdatedAt);
    const fetchPending = useTimeAdjustmentApprovalStore((s) => s.fetchPending);

    const [search, setSearch] = useState('');
    const [selected, setSelected] = useState<ApprovalTimeAdjustmentRow | null>(null);

    useEffect(() => {
        if (pendingFetched) return;
        fetchPending().catch(() => toast.error('Failed to load pending time adjustment approvals.'));
    }, [pendingFetched, fetchPending]);

    const filteredData = useMemo(() => {
        if (!search) return pending.data;

        const term = search.toLowerCase();
        return pending.data.filter((row) =>
            [row.taAppNo, row.taAppDate, row.taID, row.taName, row.taCosCenter, row.department, row.taDate, row.taType, row.taReason].some(
                (value) => String(value ?? '').toLowerCase().includes(term)
            )
        );
    }, [search, pending.data]);

    const handleRefresh = () =>
        fetchPending().catch(() => toast.error('Failed to load pending time adjustment approvals.'));

    const columns = [
        {
            key: 'taAppNo',
            label: 'App #',
            render: (row: ApprovalTimeAdjustmentRow) => (
                <Group gap={6} wrap="nowrap">
                    <span>{row.taAppNo}</span>
                    {Number(row.approverLocked ?? 0) === 1 && (
                        <Tooltip label="Payroll locked">
                            <IconLock size={14} />
                        </Tooltip>
                    )}
                </Group>
            ),
        },
        { key: 'taAppDate', label: 'App Date' },
        { key: 'taID', label: 'Employee ID' },
        { key: 'taName', label: 'Employee Name' },
        { key: 'taCosCenter', label: 'Cost Center' },
        { key: 'department', label: 'Department' },
        { key: 'taDate', label: 'Date' },
        { key: 'taType', label: 'Type' },
        { key: 'taReason', label: 'Reason' },
        {
            key: 'actions',
            label: 'Actions',
            render: (row: ApprovalTimeAdjustmentRow) => (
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

            <BulkApprovalTable data={filteredData} columns={columns} loading={pending.fetching} queue="time-adjustment" onComplete={handleRefresh} />

            <TimeAdjustmentApprovalDetailsModal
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

export default PendingTimeAdjustmentApplicationTable;
