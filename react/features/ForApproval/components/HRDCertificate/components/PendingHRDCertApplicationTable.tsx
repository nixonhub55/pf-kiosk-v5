import { useEffect, useMemo, useState } from 'react';

import { Button, Group, TextInput, Tooltip } from '@mantine/core';
import { IconArrowRight, IconLock, IconSearch } from '@tabler/icons-react';
import toast from 'react-hot-toast';

import { createTableResource } from '@common/helpers';

import HrdCertificateApprovalDetailsModal from '@features/ForApproval/components/HRDCertificate/components/HrdCertificateApprovalDetailsModal';
import { useHrdCertificateApprovalStore } from '@features/ForApproval/components/HRDCertificate/store';
import type { ApprovalHrdCertificateRow } from '@features/ForApproval/components/HRDCertificate/types';

import { PaginatedTable } from '@shared/components/common/PaginatedTable';
import TableRefreshControl from '@shared/components/common/TableRefreshControl';
import { useBreakpoint } from '@shared/hooks/useBreakpoint';

const resource = createTableResource('Application');

const PendingHRDCertApplicationTable = () => {
    const isNarrow = useBreakpoint(550);

    const pending = useHrdCertificateApprovalStore((s) => s.pending);
    const pendingFetched = useHrdCertificateApprovalStore((s) => s.pending.fetched);
    const pendingUpdatedAt = useHrdCertificateApprovalStore((s) => s.pendingUpdatedAt);
    const fetchPending = useHrdCertificateApprovalStore((s) => s.fetchPending);

    const [search, setSearch] = useState('');
    const [selected, setSelected] = useState<ApprovalHrdCertificateRow | null>(null);

    useEffect(() => {
        if (pendingFetched) return;
        fetchPending().catch(() => toast.error('Failed to load pending HRD certificate approvals.'));
    }, [pendingFetched, fetchPending]);

    const filteredData = useMemo(() => {
        if (!search) return pending.data;

        const term = search.toLowerCase();
        return pending.data.filter((row) =>
            [row.appNo, row.requestDate, row.identityID, row.name, row.costName, row.department, row.dateNeeded, row.certOfemp, row.otherPurposeDetail].some(
                (value) => String(value ?? '').toLowerCase().includes(term)
            )
        );
    }, [search, pending.data]);

    const handleRefresh = () =>
        fetchPending().catch(() => toast.error('Failed to load pending HRD certificate approvals.'));

    const columns = [
        {
            key: 'appNo',
            label: 'App #',
            render: (row: ApprovalHrdCertificateRow) => (
                <Group gap={6} wrap="nowrap">
                    <span>{row.appNo}</span>
                    {Number(row.approverLocked ?? 0) === 1 && (
                        <Tooltip label="Payroll locked">
                            <IconLock size={14} />
                        </Tooltip>
                    )}
                </Group>
            ),
        },
        { key: 'requestDate', label: 'App Date' },
        { key: 'identityID', label: 'Employee ID' },
        { key: 'name', label: 'Employee Name' },
        { key: 'costName', label: 'Cost Center' },
        { key: 'department', label: 'Department' },
        { key: 'dateNeeded', label: 'Date' },
        { key: 'certOfemp', label: 'Certificate Of Employment' },
        {
            key: 'actions',
            label: 'Actions',
            render: (row: ApprovalHrdCertificateRow) => (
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

            <HrdCertificateApprovalDetailsModal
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

export default PendingHRDCertApplicationTable;
