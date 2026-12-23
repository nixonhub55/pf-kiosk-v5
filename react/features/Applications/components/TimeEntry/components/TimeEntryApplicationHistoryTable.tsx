import { useEffect, useMemo, useState } from 'react';

import { Button, Group, Loader, Modal, Textarea,TextInput } from '@mantine/core';
import { IconArrowRight, IconSearch } from '@tabler/icons-react';
import toast from 'react-hot-toast';

import { createTableResource } from '@common/helpers';

import ApplicationFilter from '@features/Applications/components/ApplicationFilter';
import { useTimeEntryStore } from '@features/Applications/components/TimeEntry/store';
import type { TimeEntryApplication } from '@features/Applications/components/TimeEntry/types';

import { ApprovalWizard } from '@shared/components/common/ApprovalWizard';
import ModalTitle from '@shared/components/common/ModalTitle';
import { PaginatedTable } from '@shared/components/common/PaginatedTable';
import TableRefreshControl from '@shared/components/common/TableRefreshControl';
import { useBreakpoint } from '@shared/hooks/useBreakpoint';
const resource = createTableResource('Application');

const TimeEntryApplicationHistoryTable = () => {
    const history = useTimeEntryStore((s) => s.history);
    const historyFetched = useTimeEntryStore((s) => s.history.fetched);
    const historyUpdatedAt = useTimeEntryStore((s) => s.historyUpdatedAt);
    const statusOptions = useTimeEntryStore((s) => s.statusOptions);
    const formData = useTimeEntryStore((s) => s.formData);
    const fetchHistory = useTimeEntryStore((s) => s.fetchHistory);
    const fetchStatusOptions = useTimeEntryStore((s) => s.fetchStatusOptions);
    const fetchForm = useTimeEntryStore((s) => s.fetchForm);

    const [search, setSearch] = useState('');
    const [filters, setFilters] = useState<{
        dateFrom: string | null;
        dateTo: string | null;
        status: string | null;
    }>({ dateFrom: null, dateTo: null, status: null });
    const [toView, setToView] = useState<TimeEntryApplication | null>(null);
    const [viewingId, setViewingId] = useState<string | null>(null);

    useEffect(() => {
        if (historyFetched) return;
        // Blade parity: filter on load with no dates and the first status option.
        fetchStatusOptions()
            .then(async (options) => {
                const firstStatus = options[0]?.val ?? '';
                setFilters((prev) => ({ ...prev, status: firstStatus || null }));
                await fetchHistory({ df: '', dt: '', status: firstStatus });
            })
            .catch(() => toast.error('Failed to load time entry history.'));
    }, [historyFetched, fetchHistory, fetchStatusOptions]);

    const filteredData = useMemo(() => {
        if (!search) return history.data;

        const term = search.toLowerCase();
        return history.data.filter((row) =>
            [row.teAppNo, row.teID, row.teName, row.teAppDate, row.teDate, row.teType, row.r_status].some((val) =>
                String(val ?? '').toLowerCase().includes(term)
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
            toast.error('Failed to load time entry history.');
        }
    };

    const handleView = async (row: TimeEntryApplication) => {
        if (!row.enc_id) return;

        setViewingId(row.enc_id);
        try {
            await fetchForm(row.enc_id);
            setToView(row);
        } catch {
            toast.error('Failed to load application details.');
        } finally {
            setViewingId(null);
        }
    };

    const details = formData?.selected_row?.rows?.[0] ?? toView;

    const columns = [
        { key: 'teAppNo', label: 'App #' },
        { key: 'teID', label: 'Emp ID' },
        { key: 'teName', label: 'Employee Name' },
        { key: 'teAppDate', label: 'App Date' },
        { key: 'teDate', label: 'Time Entry Date' },
        { key: 'teType', label: 'Type' },
        { key: 'r_status', label: 'Status' },
        {
            key: 'actions',
            label: 'Actions',
            render: (row: TimeEntryApplication) => (
                <Button
                    variant="filled"
                    size="xs"
                    onClick={() => handleView(row)}
                    loading={viewingId === row.enc_id}
                    disabled={viewingId !== null && viewingId !== row.enc_id}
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
                <Group wrap="nowrap" className={useBreakpoint(785) ? 'w-auto' : 'w-full'}>
                    <TextInput
                        placeholder={`Search ${resource.lower}...`}
                        leftSection={<IconSearch size={16} />}
                        value={search}
                        onChange={(e) => setSearch(e.currentTarget.value)}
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

            <Modal
                title={<ModalTitle title="Time Entry Application Details" />}
                opened={toView !== null}
                onClose={() => setToView(null)}
                size={700}
                centered
            >
                {viewingId && !details ? (
                    <Group justify="center" py="xl">
                        <Loader size="sm" />
                    </Group>
                ) : (
                    <div className="space-y-3">
                        <Group grow>
                            <TextInput label="Application Number" readOnly value={details?.teAppNo ?? ''} />
                            <TextInput label="Application Date" readOnly value={details?.teAppDate ?? ''} />
                            <TextInput label="Cost Center" readOnly value={details?.teCosCenter ?? ''} />
                        </Group>
                        <Group grow>
                            <TextInput label="Employee ID" readOnly value={details?.teID ?? ''} />
                            <TextInput label="Employee Name" readOnly value={details?.teName ?? ''} />
                            <TextInput label="Department" readOnly value={details?.department ?? ''} />
                        </Group>
                        <Group grow>
                            <TextInput label="Time Entry Date" readOnly value={details?.teDate ?? ''} />
                            <TextInput label="Time Entry Type" readOnly value={details?.teType ?? ''} />
                            <TextInput label="Time Entry Time" readOnly value={details?.teTime ?? ''} />
                        </Group>
                        <Textarea label="Reason" readOnly autosize minRows={2} value={details?.teReason ?? ''} />
                        <TextInput label="Status" readOnly value={details?.r_status ?? ''} />
                    </div>
                )}
                <ApprovalWizard steps={formData?.wizard?.rows} />
            </Modal>
        </>
    );
};

export default TimeEntryApplicationHistoryTable;
