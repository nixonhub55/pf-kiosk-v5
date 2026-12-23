import { useEffect, useMemo, useState } from 'react';

import { Button, Group, TextInput, Tooltip } from '@mantine/core';
import { IconArrowRight, IconLock, IconSearch } from '@tabler/icons-react';
import toast from 'react-hot-toast';

import { createTableResource } from '@common/helpers';

import OvertimeApprovalDetailsModal from '@features/ForApproval/components/Overtime/components/OvertimeApprovalDetailsModal';
import { useOvertimeApprovalStore } from '@features/ForApproval/components/Overtime/store';
import type { ApprovalOvertimeRow } from '@features/ForApproval/components/Overtime/types';

import BulkApprovalTable from '@features/ForApproval/components/BulkApprovalTable';
import TableRefreshControl from '@shared/components/common/TableRefreshControl';
import { useBreakpoint } from '@shared/hooks/useBreakpoint';

const resource = createTableResource('Application');

const PendingOTApplicationTable = () => {
    const isNarrow = useBreakpoint(550);

    const pending = useOvertimeApprovalStore((s) => s.pending);
    const pendingFetched = useOvertimeApprovalStore((s) => s.pending.fetched);
    const pendingUpdatedAt = useOvertimeApprovalStore((s) => s.pendingUpdatedAt);
    const fetchPending = useOvertimeApprovalStore((s) => s.fetchPending);

    const [search, setSearch] = useState('');
    const [selected, setSelected] = useState<ApprovalOvertimeRow | null>(null);

    useEffect(() => {
        if (pendingFetched) return;
        fetchPending().catch(() => toast.error('Failed to load pending overtime approvals.'));
    }, [pendingFetched, fetchPending]);

    const filteredData = useMemo(() => {
        if (!search) return pending.data;

        const term = search.toLowerCase();
        return pending.data.filter((row) =>
            [row.otAppNo, row.otAppDate, row.otID, row.otName, row.otCosCenter, row.department, row.otDate, row.otType, row.otReason].some(
                (value) => String(value ?? '').toLowerCase().includes(term)
            )
        );
    }, [search, pending.data]);

    const handleRefresh = () =>
        fetchPending().catch(() => toast.error('Failed to load pending overtime approvals.'));

    const columns = [
        {
            key: 'otAppNo',
            label: 'App #',
            render: (row: ApprovalOvertimeRow) => (
                <Group gap={6} wrap="nowrap">
                    <span>{row.otAppNo}</span>
                    {Number(row.approverLocked ?? 0) === 1 && (
                        <Tooltip label="Payroll locked">
                            <IconLock size={14} />
                        </Tooltip>
                    )}
                </Group>
            ),
        },
        { key: 'otAppDate', label: 'App Date' },
        { key: 'otID', label: 'Employee ID' },
        { key: 'otName', label: 'Employee Name' },
        { key: 'otCosCenter', label: 'Cost Center' },
        { key: 'department', label: 'Department' },
        { key: 'otDate', label: 'Date' },
        { key: 'otType', label: 'Type' },
        { key: 'otReason', label: 'Reason' },
        {
            key: 'actions',
            label: 'Actions',
            render: (row: ApprovalOvertimeRow) => (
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

            <BulkApprovalTable data={filteredData} columns={columns} loading={pending.fetching} queue="overtime" onComplete={handleRefresh} />

            <OvertimeApprovalDetailsModal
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

export default PendingOTApplicationTable;
