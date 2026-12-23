import { useEffect, useMemo, useState } from 'react';

import { Button, Group, TextInput } from '@mantine/core';
import { IconArrowRight, IconSearch } from '@tabler/icons-react';
import toast from 'react-hot-toast';

import { createTableResource } from '@common/helpers';

import ApplicationFilter from '@features/Applications/components/ApplicationFilter';
import LeaveApprovalDetailsModal from '@features/ForApproval/components/Leave/components/LeaveApprovalDetailsModal';
import { useLeaveApprovalStore } from '@features/ForApproval/components/Leave/store';
import type { ApprovalLeaveRow } from '@features/ForApproval/components/Leave/types';

import { PaginatedTable } from '@shared/components/common/PaginatedTable';
import TableRefreshControl from '@shared/components/common/TableRefreshControl';
import { useBreakpoint } from '@shared/hooks/useBreakpoint';

const resource = createTableResource('Application');

const LeaveApplicationHistoryTable = () => {
    const isWide = useBreakpoint(785);

    const history = useLeaveApprovalStore((s) => s.history);
    const historyFetched = useLeaveApprovalStore((s) => s.history.fetched);
    const historyUpdatedAt = useLeaveApprovalStore((s) => s.historyUpdatedAt);
    const statusOptions = useLeaveApprovalStore((s) => s.statusOptions);
    const fetchHistory = useLeaveApprovalStore((s) => s.fetchHistory);
    const fetchStatusOptions = useLeaveApprovalStore((s) => s.fetchStatusOptions);

    const [search, setSearch] = useState('');
    const [selected, setSelected] = useState<ApprovalLeaveRow | null>(null);
    const [filters, setFilters] = useState<{
        dateFrom: string | null;
        dateTo: string | null;
        status: string | null;
    }>({ dateFrom: null, dateTo: null, status: null });

    useEffect(() => {
        if (historyFetched) return;

        // Blade's filter button calls Filter_HistoryRequester with pint_mode 0;
        // its initial pint_mode 1 call returns no rows with an empty status, so
        // load the working (empty-filter) view immediately.
        fetchStatusOptions()
            .then(async (options) => {
                const firstStatus = options[0]?.val ?? '';
                setFilters((prev) => ({ ...prev, status: firstStatus }));
                await fetchHistory({ df: '', dt: '', status: firstStatus });
            })
            .catch(() => toast.error('Failed to load leave approval history.'));
    }, [historyFetched, fetchHistory, fetchStatusOptions]);

    const filteredData = useMemo(() => {
        if (!search) return history.data;

        const term = search.toLowerCase();
        return history.data.filter((row) =>
            [row.laAppNo, row.laID, row.laName, row.laAppDate, row.laDateFrom, row.laType, row.r_status].some((value) =>
                String(value ?? '').toLowerCase().includes(term)
            )
        );
    }, [search, history.data]);

    const handleApplyFilter = async () => {
        try {
            await fetchHistory({
                df: filters.dateFrom ?? '',
                dt: filters.dateTo ?? '',
                status: filters.status ?? '',
            });
        } catch {
            toast.error('Failed to load leave approval history.');
        }
    };

    const columns = [
        { key: 'laAppNo', label: 'App #' },
        { key: 'laID', label: 'Emp ID' },
        { key: 'laName', label: 'Employee Name' },
        { key: 'laAppDate', label: 'App Date' },
        { key: 'laDateFrom', label: 'Date From' },
        { key: 'laType', label: 'Type' },
        { key: 'r_status', label: 'Status' },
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
            <Group my={{ base: 'md', sm: 'lg' }} justify="space-between" gap="xs">
                <Group wrap="nowrap" className={isWide ? 'w-auto' : 'w-full'}>
                    <TextInput
                        placeholder={`Search ${resource.lower}...`}
                        leftSection={<IconSearch size={16} />}
                        value={search}
                        onChange={(event) => setSearch(event.currentTarget.value)}
                        className="flex-1"
                    />
                    <ApplicationFilter
                        filters={filters}
                        setFilters={setFilters}
                        statusOptions={statusOptions.map((option) => ({ label: option.txt, value: option.val }))}
                        onApplyFilter={handleApplyFilter}
                    />
                </Group>

                <TableRefreshControl
                    lastUpdated={historyUpdatedAt}
                    loading={history.fetching}
                    onRefresh={handleApplyFilter}
                />
            </Group>

            <PaginatedTable data={filteredData} columns={columns} loading={history.fetching} />

            <LeaveApprovalDetailsModal
                opened={selected !== null}
                encId={selected?.enc_id ?? null}
                onClose={() => setSelected(null)}
            />
        </>
    );
};

export default LeaveApplicationHistoryTable;
