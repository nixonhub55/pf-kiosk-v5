import { useEffect, useMemo, useState } from 'react';

import { Button, Group, TextInput, Tooltip } from '@mantine/core';
import { IconArrowRight, IconLock, IconSearch } from '@tabler/icons-react';
import toast from 'react-hot-toast';

import { createTableResource } from '@common/helpers';

import OfficialBusinessApprovalDetailsModal from '@features/ForApproval/components/OfficialBusiness/components/OfficialBusinessApprovalDetailsModal';
import { useOfficialBusinessApprovalStore } from '@features/ForApproval/components/OfficialBusiness/store';
import type { ApprovalOfficialBusinessRow } from '@features/ForApproval/components/OfficialBusiness/types';

import BulkApprovalTable from '@features/ForApproval/components/BulkApprovalTable';
import TableRefreshControl from '@shared/components/common/TableRefreshControl';
import { useBreakpoint } from '@shared/hooks/useBreakpoint';

const resource = createTableResource('Application');

const PendingOBApplicationTable = () => {
    const isNarrow = useBreakpoint(550);

    const pending = useOfficialBusinessApprovalStore((s) => s.pending);
    const pendingFetched = useOfficialBusinessApprovalStore((s) => s.pending.fetched);
    const pendingUpdatedAt = useOfficialBusinessApprovalStore((s) => s.pendingUpdatedAt);
    const fetchPending = useOfficialBusinessApprovalStore((s) => s.fetchPending);

    const [search, setSearch] = useState('');
    const [selected, setSelected] = useState<ApprovalOfficialBusinessRow | null>(null);

    useEffect(() => {
        if (pendingFetched) return;
        fetchPending().catch(() => toast.error('Failed to load pending official business approvals.'));
    }, [pendingFetched, fetchPending]);

    const filteredData = useMemo(() => {
        if (!search) return pending.data;

        const term = search.toLowerCase();
        return pending.data.filter((row) =>
            [row.obAppNo, row.obAppDate, row.obID, row.obName, row.obCosCenter, row.department, row.obDate, row.obType, row.obReason].some(
                (value) => String(value ?? '').toLowerCase().includes(term)
            )
        );
    }, [search, pending.data]);

    const handleRefresh = () =>
        fetchPending().catch(() => toast.error('Failed to load pending official business approvals.'));

    const columns = [
        {
            key: 'obAppNo',
            label: 'App #',
            render: (row: ApprovalOfficialBusinessRow) => (
                <Group gap={6} wrap="nowrap">
                    <span>{row.obAppNo}</span>
                    {Number(row.approverLocked ?? 0) === 1 && (
                        <Tooltip label="Payroll locked">
                            <IconLock size={14} />
                        </Tooltip>
                    )}
                </Group>
            ),
        },
        { key: 'obAppDate', label: 'App Date' },
        { key: 'obID', label: 'Employee ID' },
        { key: 'obName', label: 'Employee Name' },
        { key: 'obCosCenter', label: 'Cost Center' },
        { key: 'department', label: 'Department' },
        { key: 'obDate', label: 'Date' },
        { key: 'obType', label: 'Type' },
        { key: 'obReason', label: 'Reason' },
        {
            key: 'actions',
            label: 'Actions',
            render: (row: ApprovalOfficialBusinessRow) => (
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

            <BulkApprovalTable data={filteredData} columns={columns} loading={pending.fetching} queue="official-business" onComplete={handleRefresh} />

            <OfficialBusinessApprovalDetailsModal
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

export default PendingOBApplicationTable;
