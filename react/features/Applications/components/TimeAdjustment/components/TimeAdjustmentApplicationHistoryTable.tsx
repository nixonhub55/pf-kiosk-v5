import { useEffect, useMemo, useState } from 'react';

import { Button, Group, Loader, Modal, Textarea,TextInput } from '@mantine/core';
import { IconArrowRight, IconSearch } from '@tabler/icons-react';
import toast from 'react-hot-toast';

import { createTableResource } from '@common/helpers';

import ApplicationFilter from '@features/Applications/components/ApplicationFilter';
import { useTimeAdjustmentStore } from '@features/Applications/components/TimeAdjustment/store';
import type { TimeAdjustmentApplication } from '@features/Applications/components/TimeAdjustment/types';

import { ApprovalWizard } from '@shared/components/common/ApprovalWizard';
import ModalTitle from '@shared/components/common/ModalTitle';
import { PaginatedTable } from '@shared/components/common/PaginatedTable';
import TableRefreshControl from '@shared/components/common/TableRefreshControl';
import { useBreakpoint } from '@shared/hooks/useBreakpoint';

const resource = createTableResource('Application');

const TimeAdjustmentApplicationHistoryTable = () => {
    const history = useTimeAdjustmentStore((s) => s.history);
    const historyFetched = useTimeAdjustmentStore((s) => s.history.fetched);
    const historyUpdatedAt = useTimeAdjustmentStore((s) => s.historyUpdatedAt);
    const statusOptions = useTimeAdjustmentStore((s) => s.statusOptions);
    const formData = useTimeAdjustmentStore((s) => s.formData);
    const fetchHistory = useTimeAdjustmentStore((s) => s.fetchHistory);
    const fetchStatusOptions = useTimeAdjustmentStore((s) => s.fetchStatusOptions);
    const fetchForm = useTimeAdjustmentStore((s) => s.fetchForm);

    const [search, setSearch] = useState('');
    const [filters, setFilters] = useState<{
        dateFrom: string | null;
        dateTo: string | null;
        status: string | null;
    }>({ dateFrom: null, dateTo: null, status: null });
    const [toView, setToView] = useState<TimeAdjustmentApplication | null>(null);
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
            .catch(() => toast.error('Failed to load time adjustment history.'));
    }, [historyFetched, fetchHistory, fetchStatusOptions]);

    const filteredData = useMemo(() => {
        if (!search) return history.data;

        const term = search.toLowerCase();
        return history.data.filter((row) =>
            [row.taAppNo, row.taID, row.taName, row.taAppDate, row.taDate, row.taType, row.r_status].some((val) =>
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
            toast.error('Failed to load time adjustment history.');
        }
    };

    const handleView = async (row: TimeAdjustmentApplication) => {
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
        { key: 'taAppNo', label: 'App #' },
        { key: 'taID', label: 'Emp ID' },
        { key: 'taName', label: 'Employee Name' },
        { key: 'taAppDate', label: 'App Date' },
        { key: 'taDate', label: 'Time Adjustment Date' },
        { key: 'taType', label: 'Type' },
        { key: 'r_status', label: 'Status' },
        {
            key: 'actions',
            label: 'Actions',
            render: (row: TimeAdjustmentApplication) => (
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
                        statusOptions={statusOptions.map((option) => ({ label: option.txt ?? option.val, value: option.val }))}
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
                title={<ModalTitle title="Time Adjustment Application Details" />}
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
                            <TextInput label="Application Number" readOnly value={details?.taAppNo ?? ''} />
                            <TextInput label="Application Date" readOnly value={details?.taAppDate ?? ''} />
                            <TextInput label="Cost Center" readOnly value={details?.taCosCenter ?? ''} />
                        </Group>
                        <Group grow>
                            <TextInput label="Employee ID" readOnly value={details?.taID ?? ''} />
                            <TextInput label="Employee Name" readOnly value={details?.taName ?? ''} />
                            <TextInput label="Department" readOnly value={details?.department ?? ''} />
                        </Group>
                        <Group grow>
                            <TextInput label="Date Adjustment" readOnly value={details?.taDate ?? ''} />
                            <TextInput label="Adjustment Type" readOnly value={details?.taType ?? ''} />
                            <TextInput label="Adjustment Time" readOnly value={details?.taTime ?? ''} />
                        </Group>
                        <Textarea label="Adjustment Reason" readOnly autosize minRows={2} value={details?.taReason ?? ''} />
                        <TextInput label="Status" readOnly value={details?.r_status ?? ''} />
                    </div>
                )}
                <ApprovalWizard steps={formData?.wizard?.rows} />
            </Modal>
        </>
    );
};

export default TimeAdjustmentApplicationHistoryTable;
