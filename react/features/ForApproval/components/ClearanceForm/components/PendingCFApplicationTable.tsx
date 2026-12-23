import { useEffect, useMemo, useState } from 'react';

import { Badge, Button, Group, TextInput } from '@mantine/core';
import { IconArrowRight, IconSearch } from '@tabler/icons-react';
import toast from 'react-hot-toast';

import { createTableResource } from '@common/helpers';

import ClearanceFormApprovalDetailsModal from '@features/ForApproval/components/ClearanceForm/components/ClearanceFormApprovalDetailsModal';
import { useClearanceFormApprovalStore } from '@features/ForApproval/components/ClearanceForm/store';
import type { ApprovalClearanceRow } from '@features/ForApproval/components/ClearanceForm/types';

import { PaginatedTable } from '@shared/components/common/PaginatedTable';
import TableRefreshControl from '@shared/components/common/TableRefreshControl';
import { useBreakpoint } from '@shared/hooks/useBreakpoint';

const resource = createTableResource('Application');

const PendingCFApplicationTable = () => {
    const isNarrow = useBreakpoint(550);

    const pending = useClearanceFormApprovalStore((s) => s.pending);
    const pendingFetched = useClearanceFormApprovalStore((s) => s.pending.fetched);
    const pendingUpdatedAt = useClearanceFormApprovalStore((s) => s.pendingUpdatedAt);
    const fetchPending = useClearanceFormApprovalStore((s) => s.fetchPending);

    const [search, setSearch] = useState('');
    const [selected, setSelected] = useState<ApprovalClearanceRow | null>(null);

    useEffect(() => {
        if (pendingFetched) return;
        fetchPending().catch(() => toast.error('Failed to load pending clearance approvals.'));
    }, [pendingFetched, fetchPending]);

    const filteredData = useMemo(() => {
        if (!search) return pending.data;

        const term = search.toLowerCase();
        return pending.data.filter((row) =>
            [row.cfAppNo, row.Name, row.cfID, row.cfDateCreated, row.cfApprovedDateTime, row.cfRemarks, row.cfStatus].some(
                (value) => String(value ?? '').toLowerCase().includes(term)
            )
        );
    }, [search, pending.data]);

    const handleRefresh = () =>
        fetchPending().catch(() => toast.error('Failed to load pending clearance approvals.'));

    const columns = [
        { key: 'cfAppNo', label: 'App #' },
        { key: 'Name', label: 'Employee Name' },
        { key: 'cfID', label: 'Form ID' },
        { key: 'cfDateCreated', label: 'Date Created' },
        { key: 'cfApprovedDateTime', label: 'Approved Date' },
        { key: 'cfRemarks', label: 'Remarks' },
        {
            key: 'cfStatus',
            label: 'Status',
            render: (row: ApprovalClearanceRow) => (
                <Badge color={row.cfStatus === 'A' ? 'green' : row.cfStatus === 'D' ? 'gray' : 'red'} variant="light">
                    {row.cfStatus === 'A' ? 'Approved' : row.cfStatus === 'D' ? 'Denied' : 'Pending'}
                </Badge>
            ),
        },
        {
            key: 'actions',
            label: 'Actions',
            render: (row: ApprovalClearanceRow) => (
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

            <PaginatedTable data={filteredData} columns={columns} loading={pending.fetching} />

            <ClearanceFormApprovalDetailsModal
                opened={selected !== null}
                encId={selected?.enc_id ?? null}
                cfId={selected?.cfID != null ? String(selected.cfID) : null}
                allowAction
                onClose={() => setSelected(null)}
                onActionComplete={handleRefresh}
            />
        </>
    );
};

export default PendingCFApplicationTable;
