import { useEffect, useMemo, useState } from 'react';

import { Button, Group, TextInput, Tooltip } from '@mantine/core';
import { IconArrowRight, IconLock, IconSearch } from '@tabler/icons-react';
import toast from 'react-hot-toast';

import { createTableResource } from '@common/helpers';

import ScheduleChangeApprovalDetailsModal from '@features/ForApproval/components/ScheduleChange/components/ScheduleChangeApprovalDetailsModal';
import { useScheduleChangeApprovalStore } from '@features/ForApproval/components/ScheduleChange/store';
import type { ApprovalScheduleChangeRow } from '@features/ForApproval/components/ScheduleChange/types';

import BulkApprovalTable from '@features/ForApproval/components/BulkApprovalTable';
import TableRefreshControl from '@shared/components/common/TableRefreshControl';
import { useBreakpoint } from '@shared/hooks/useBreakpoint';

const resource = createTableResource('Application');

const PendingSCApplicationTable = () => {
    const isNarrow = useBreakpoint(550);

    const pending = useScheduleChangeApprovalStore((s) => s.pending);
    const pendingFetched = useScheduleChangeApprovalStore((s) => s.pending.fetched);
    const pendingUpdatedAt = useScheduleChangeApprovalStore((s) => s.pendingUpdatedAt);
    const fetchPending = useScheduleChangeApprovalStore((s) => s.fetchPending);

    const [search, setSearch] = useState('');
    const [selected, setSelected] = useState<ApprovalScheduleChangeRow | null>(null);

    useEffect(() => {
        if (pendingFetched) return;
        fetchPending().catch(() => toast.error('Failed to load pending schedule change approvals.'));
    }, [pendingFetched, fetchPending]);

    const filteredData = useMemo(() => {
        if (!search) return pending.data;

        const term = search.toLowerCase();
        return pending.data.filter((row) =>
            [row.scAppNo, row.scAppDate, row.scID, row.scName, row.center, row.department, row.scPayrollPeriod, row.scSchedule, row.scReason].some(
                (value) => String(value ?? '').toLowerCase().includes(term)
            )
        );
    }, [search, pending.data]);

    const handleRefresh = () =>
        fetchPending().catch(() => toast.error('Failed to load pending schedule change approvals.'));

    const columns = [
        {
            key: 'scAppNo',
            label: 'App #',
            render: (row: ApprovalScheduleChangeRow) => (
                <Group gap={6} wrap="nowrap">
                    <span>{row.scAppNo}</span>
                    {Number(row.approverLocked ?? 0) === 1 && (
                        <Tooltip label="Payroll locked">
                            <IconLock size={14} />
                        </Tooltip>
                    )}
                </Group>
            ),
        },
        { key: 'scAppDate', label: 'App Date' },
        { key: 'scID', label: 'Employee ID' },
        { key: 'scName', label: 'Employee Name' },
        { key: 'center', label: 'Cost Center' },
        { key: 'department', label: 'Department' },
        { key: 'scPayrollPeriod', label: 'Payroll Period' },
        { key: 'scSchedule', label: 'New Schedule' },
        { key: 'scReason', label: 'Reason' },
        {
            key: 'actions',
            label: 'Actions',
            render: (row: ApprovalScheduleChangeRow) => (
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

            <BulkApprovalTable data={filteredData} columns={columns} loading={pending.fetching} queue="schedule-change" onComplete={handleRefresh} />

            <ScheduleChangeApprovalDetailsModal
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

export default PendingSCApplicationTable;
