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

const CFApplicationHistoryTable = () => {
    const isWide = useBreakpoint(785);

    const history = useClearanceFormApprovalStore((s) => s.history);
    const historyFetched = useClearanceFormApprovalStore((s) => s.history.fetched);
    const historyUpdatedAt = useClearanceFormApprovalStore((s) => s.historyUpdatedAt);
    const fetchHistory = useClearanceFormApprovalStore((s) => s.fetchHistory);

    const [search, setSearch] = useState('');
    const [selected, setSelected] = useState<ApprovalClearanceRow | null>(null);

    useEffect(() => {
        if (historyFetched) return;
        fetchHistory().catch(() => toast.error('Failed to load clearance approval history.'));
    }, [historyFetched, fetchHistory]);

    const filteredData = useMemo(() => {
        if (!search) return history.data;

        const term = search.toLowerCase();
        return history.data.filter((row) =>
            [row.cfAppNo, row.Name, row.cfID, row.cfDateCreated, row.cfApprovedDateTime, row.cfRemarks, row.cfStatus].some((value) =>
                String(value ?? '').toLowerCase().includes(term)
            )
        );
    }, [search, history.data]);

    const handleRefresh = () =>
        fetchHistory().catch(() => toast.error('Failed to load clearance approval history.'));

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
            <Group my={{ base: 'md', sm: 'lg' }} justify="space-between" gap="xs">
                <Group wrap="nowrap" className={isWide ? 'w-auto' : 'w-full'}>
                    <TextInput
                        placeholder={`Search ${resource.lower}...`}
                        leftSection={<IconSearch size={16} />}
                        value={search}
                        onChange={(event) => setSearch(event.currentTarget.value)}
                        className="flex-1"
                    />
                </Group>

                <TableRefreshControl
                    lastUpdated={historyUpdatedAt}
                    loading={history.fetching}
                    onRefresh={handleRefresh}
                />
            </Group>

            <PaginatedTable data={filteredData} columns={columns} loading={history.fetching} />

            <ClearanceFormApprovalDetailsModal
                opened={selected !== null}
                encId={selected?.enc_id ?? null}
                cfId={selected?.cfID != null ? String(selected.cfID) : null}
                onClose={() => setSelected(null)}
            />
        </>
    );
};

export default CFApplicationHistoryTable;
