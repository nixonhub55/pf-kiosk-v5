import { useEffect, useMemo, useState } from 'react';

import { Button, Group, TextInput } from '@mantine/core';
import { IconArrowRight, IconSearch } from '@tabler/icons-react';
import toast from 'react-hot-toast';

import { createTableResource } from '@common/helpers';

import AuthorityToDeductDetailsModal from '@features/Applications/components/AuthorityToDeduct/components/AuthorityToDeductDetailsModal';
import { coverPeriod, formatDate, formatPeso } from '@features/Applications/components/AuthorityToDeduct/helpers';
import { useAuthorityToDeductStore } from '@features/Applications/components/AuthorityToDeduct/store';
import type { AuthorityToDeductRow } from '@features/Applications/components/AuthorityToDeduct/types';

import { PaginatedTable } from '@shared/components/common/PaginatedTable';
import TableRefreshControl from '@shared/components/common/TableRefreshControl';
import { useBreakpoint } from '@shared/hooks/useBreakpoint';
import type { Column } from '@shared/types';

const resource = createTableResource('Application');

const PendingATDApplicationTable = () => {
    const pending = useAuthorityToDeductStore((s) => s.pending);
    const pendingFetched = useAuthorityToDeductStore((s) => s.pending.fetched);
    const pendingUpdatedAt = useAuthorityToDeductStore((s) => s.pendingUpdatedAt);
    const fetchPending = useAuthorityToDeductStore((s) => s.fetchPending);

    const [search, setSearch] = useState('');
    const [selectedFormNo, setSelectedFormNo] = useState<string | null>(null);

    useEffect(() => {
        if (pendingFetched) return;
        fetchPending().catch(() => toast.error('Failed to load Authority to Deduct applications.'));
    }, [pendingFetched, fetchPending]);

    const filteredData = useMemo(() => {
        if (!search) return pending.data;

        const term = search.toLowerCase();
        return pending.data.filter((row) =>
            [row.appNo, row.formNo, row.effectiveDate, row.dateCreated, row.purpose, row.remarks].some((val) =>
                String(val ?? '').toLowerCase().includes(term)
            )
        );
    }, [search, pending.data]);

    const columns: Column<AuthorityToDeductRow>[] = [
        { key: 'appNo', label: 'App #' },
        { key: 'formNo', label: 'Form No' },
        {
            key: 'effectiveDate',
            label: 'Effective Date',
            render: (row) => formatDate(row.effectiveDate),
        },
        {
            key: 'dateCreated',
            label: 'Date Prepared',
            render: (row) => formatDate(row.dateCreated),
        },
        { key: 'purpose', label: 'Purpose of Deduction' },
        {
            key: 'totalAmount',
            label: 'Total Amount',
            render: (row) => formatPeso(row.totalAmount),
        },
        {
            key: 'amountDeductedPerPayroll',
            label: 'Amortization',
            render: (row) => formatPeso(row.amountDeductedPerPayroll),
        },
        {
            key: 'lastDateofDeduction',
            label: 'Cover Period',
            render: (row) => coverPeriod(row),
        },
        { key: 'terms', label: 'Terms' },
        { key: 'remarks', label: 'Remarks' },
        {
            key: 'actions',
            label: 'Actions',
            render: (row) => (
                <Button
                    variant="filled"
                    size="xs"
                    onClick={() => setSelectedFormNo(row.formNo)}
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
                <Group wrap="nowrap" className={useBreakpoint(550) ? 'w-auto' : 'w-full'}>
                    <TextInput
                        placeholder={`Search ${resource.lower}...`}
                        leftSection={<IconSearch size={16} />}
                        value={search}
                        onChange={(e) => setSearch(e.currentTarget.value)}
                        className="flex-1 w-full"
                    />
                </Group>

                <TableRefreshControl
                    lastUpdated={pendingUpdatedAt}
                    loading={pending.fetching}
                    onRefresh={() =>
                        fetchPending().catch(() => toast.error('Failed to load Authority to Deduct applications.'))
                    }
                />
            </Group>

            <PaginatedTable data={filteredData} columns={columns} loading={pending.fetching} />

            <AuthorityToDeductDetailsModal
                opened={selectedFormNo !== null}
                formNo={selectedFormNo}
                allowAction
                onClose={() => setSelectedFormNo(null)}
            />
        </>
    );
};

export default PendingATDApplicationTable;
