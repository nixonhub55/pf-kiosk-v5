import { useEffect, useMemo, useState } from 'react';

import { Button, Group, TextInput, Tooltip } from '@mantine/core';
import { IconArrowRight, IconLock, IconSearch } from '@tabler/icons-react';
import toast from 'react-hot-toast';

import { createTableResource } from '@common/helpers';

import LeaveApprovalDetailsModal from '@features/ForApproval/components/Leave/components/LeaveApprovalDetailsModal';
import { useLeaveApprovalStore } from '@features/ForApproval/components/Leave/store';
import type { ApprovalLeaveRow } from '@features/ForApproval/components/Leave/types';

import BulkApprovalTable from '@features/ForApproval/components/BulkApprovalTable';
import TableRefreshControl from '@shared/components/common/TableRefreshControl';
import { useBreakpoint } from '@shared/hooks/useBreakpoint';

const resource = createTableResource('Application');

const PendingLeaveApplicationTable = () => {
    const isNarrow = useBreakpoint(550);

    const pending = useLeaveApprovalStore((s) => s.pending);
    const pendingFetched = useLeaveApprovalStore((s) => s.pending.fetched);
    const pendingUpdatedAt = useLeaveApprovalStore((s) => s.pendingUpdatedAt);
    const fetchPending = useLeaveApprovalStore((s) => s.fetchPending);

    const [search, setSearch] = useState('');
    const [selected, setSelected] = useState<ApprovalLeaveRow | null>(null);

    useEffect(() => {
        if (pendingFetched) return;
        fetchPending().catch(() => toast.error('Failed to load pending leave approvals.'));
    }, [pendingFetched, fetchPending]);

    const filteredData = useMemo(() => {
        if (!search) return pending.data;

        const term = search.toLowerCase();
        return pending.data.filter((row) =>
            [row.laAppNo, row.laAppDate, row.laID, row.laName, row.costName, row.department, row.laDateFrom, row.laType, row.laReason].some(
                (value) => String(value ?? '').toLowerCase().includes(term)
            )
        );
    }, [search, pending.data]);

    const handleRefresh = () =>
        fetchPending().catch(() => toast.error('Failed to load pending leave approvals.'));

    const columns = [
        {
            key: 'laAppNo',
            label: 'App #',
            render: (row: ApprovalLeaveRow) => (
                <Group gap={6} wrap="nowrap">
                    <span>{row.laAppNo}</span>
                    {Number(row.approverLocked ?? 0) === 1 && (
                        <Tooltip label="Payroll locked">
                            <IconLock size={14} />
                        </Tooltip>
                    )}
                </Group>
            ),
        },
        { key: 'laAppDate', label: 'App Date' },
        { key: 'laID', label: 'Employee ID' },
        { key: 'laName', label: 'Employee Name' },
        { key: 'costName', label: 'Cost Center' },
        { key: 'department', label: 'Department' },
        { key: 'laDateFrom', label: 'Date' },
        { key: 'laType', label: 'Type' },
        { key: 'laReason', label: 'Reason' },
        {
            key: 'actions',
            label: 'Actions',
            render: (row: ApprovalLeaveRow) => (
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

            <BulkApprovalTable data={filteredData} columns={columns} loading={pending.fetching} queue="leave" onComplete={handleRefresh} />

            <LeaveApprovalDetailsModal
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

export default PendingLeaveApplicationTable;
