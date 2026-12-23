import { useEffect, useMemo, useState } from 'react';

import { Button, Group, TextInput, Tooltip } from '@mantine/core';
import { IconArrowRight, IconLock, IconSearch } from '@tabler/icons-react';
import toast from 'react-hot-toast';

import { createTableResource } from '@common/helpers';

import TimeEntryApprovalDetailsModal from '@features/ForApproval/components/TimeEntry/components/TimeEntryApprovalDetailsModal';
import { useTimeEntryApprovalStore } from '@features/ForApproval/components/TimeEntry/store';
import type { ApprovalTimeEntryRow } from '@features/ForApproval/components/TimeEntry/types';

import BulkApprovalTable from '@features/ForApproval/components/BulkApprovalTable';
import TableRefreshControl from '@shared/components/common/TableRefreshControl';
import { useBreakpoint } from '@shared/hooks/useBreakpoint';

const resource = createTableResource('Application');

const PendingTimeEntryApplicationTable = () => {
    const isNarrow = useBreakpoint(550);

    const pending = useTimeEntryApprovalStore((s) => s.pending);
    const pendingFetched = useTimeEntryApprovalStore((s) => s.pending.fetched);
    const pendingUpdatedAt = useTimeEntryApprovalStore((s) => s.pendingUpdatedAt);
    const fetchPending = useTimeEntryApprovalStore((s) => s.fetchPending);

    const [search, setSearch] = useState('');
    const [selected, setSelected] = useState<ApprovalTimeEntryRow | null>(null);

    useEffect(() => {
        if (pendingFetched) return;
        fetchPending().catch(() => toast.error('Failed to load pending time entry approvals.'));
    }, [pendingFetched, fetchPending]);

    const filteredData = useMemo(() => {
        if (!search) return pending.data;

        const term = search.toLowerCase();
        return pending.data.filter((row) =>
            [row.teAppNo, row.teAppDate, row.teID, row.teName, row.teCosCenter, row.department, row.teDate, row.teType, row.teReason].some(
                (value) => String(value ?? '').toLowerCase().includes(term)
            )
        );
    }, [search, pending.data]);

    const handleRefresh = () =>
        fetchPending().catch(() => toast.error('Failed to load pending time entry approvals.'));

    const columns = [
        {
            key: 'teAppNo',
            label: 'App #',
            render: (row: ApprovalTimeEntryRow) => (
                <Group gap={6} wrap="nowrap">
                    <span>{row.teAppNo}</span>
                    {Number(row.approverLocked ?? 0) === 1 && (
                        <Tooltip label="Payroll locked">
                            <IconLock size={14} />
                        </Tooltip>
                    )}
                </Group>
            ),
        },
        { key: 'teAppDate', label: 'App Date' },
        { key: 'teID', label: 'Employee ID' },
        { key: 'teName', label: 'Employee Name' },
        { key: 'teCosCenter', label: 'Cost Center' },
        { key: 'department', label: 'Department' },
        { key: 'teDate', label: 'Date' },
        { key: 'teType', label: 'Type' },
        { key: 'teReason', label: 'Reason' },
        {
            key: 'actions',
            label: 'Actions',
            render: (row: ApprovalTimeEntryRow) => (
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

            <BulkApprovalTable data={filteredData} columns={columns} loading={pending.fetching} queue="time-entry" onComplete={handleRefresh} />

            <TimeEntryApprovalDetailsModal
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

export default PendingTimeEntryApplicationTable;
