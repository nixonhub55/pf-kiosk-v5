import { useEffect, useMemo, useState } from 'react';

import { Button, Group, Loader, Modal, Textarea,TextInput } from '@mantine/core';
import { IconArrowRight, IconSearch } from '@tabler/icons-react';
import toast from 'react-hot-toast';

import { createTableResource } from '@common/helpers';

import ApplicationFilter from '@features/Applications/components/ApplicationFilter';
import { useScheduleChangeStore } from '@features/Applications/components/ScheduleChange/store';
import type { ScheduleChangeApplication } from '@features/Applications/components/ScheduleChange/types';

import { ApprovalWizard } from '@shared/components/common/ApprovalWizard';
import ModalTitle from '@shared/components/common/ModalTitle';
import { PaginatedTable } from '@shared/components/common/PaginatedTable';
import TableRefreshControl from '@shared/components/common/TableRefreshControl';
import { useBreakpoint } from '@shared/hooks/useBreakpoint';

const resource = createTableResource('Application');

const SCApplicationHistoryTable = () => {
    const history = useScheduleChangeStore((s) => s.history);
    const historyFetched = useScheduleChangeStore((s) => s.history.fetched);
    const historyUpdatedAt = useScheduleChangeStore((s) => s.historyUpdatedAt);
    const statusOptions = useScheduleChangeStore((s) => s.statusOptions);
    const formData = useScheduleChangeStore((s) => s.formData);
    const fetchHistory = useScheduleChangeStore((s) => s.fetchHistory);
    const fetchStatusOptions = useScheduleChangeStore((s) => s.fetchStatusOptions);
    const fetchForm = useScheduleChangeStore((s) => s.fetchForm);

    const [search, setSearch] = useState('');
    const [filters, setFilters] = useState<{
        dateFrom: string | null;
        dateTo: string | null;
        status: string | null;
    }>({ dateFrom: null, dateTo: null, status: null });
    const [toView, setToView] = useState<ScheduleChangeApplication | null>(null);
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
            .catch(() => toast.error('Failed to load schedule change history.'));
    }, [historyFetched, fetchHistory, fetchStatusOptions]);

    const filteredData = useMemo(() => {
        if (!search) return history.data;

        const term = search.toLowerCase();
        return history.data.filter((row) =>
            [row.scAppNo, row.scID, row.scName, row.scAppDate, row.scPreviousSched, row.scSchedule, row.r_status].some(
                (val) => String(val ?? '').toLowerCase().includes(term)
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
            toast.error('Failed to load schedule change history.');
        }
    };

    const handleView = async (row: ScheduleChangeApplication) => {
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

    const details = formData?.sched_details?.rows?.[0] ?? toView;

    const columns = [
        { key: 'scAppNo', label: 'App #' },
        { key: 'scID', label: 'Emp ID' },
        { key: 'scName', label: 'Employee Name' },
        { key: 'scAppDate', label: 'App Date' },
        { key: 'scPayrollPeriod', label: 'Payroll Period' },
        { key: 'scPreviousSched', label: 'Previous Schedule' },
        { key: 'scSchedule', label: 'Requested Schedule' },
        { key: 'r_status', label: 'Status' },
        {
            key: 'actions',
            label: 'Actions',
            render: (row: ScheduleChangeApplication) => (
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
                title={<ModalTitle title="Schedule Change Application Details" />}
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
                            <TextInput label="Application Number" readOnly value={details?.scAppNo ?? ''} />
                            <TextInput label="Application Date" readOnly value={details?.scAppDate ?? ''} />
                            <TextInput label="Cost Center" readOnly value={details?.center ?? ''} />
                        </Group>
                        <Group grow>
                            <TextInput label="Employee ID" readOnly value={details?.scID ?? ''} />
                            <TextInput label="Employee Name" readOnly value={details?.scName ?? ''} />
                            <TextInput label="Department" readOnly value={details?.department ?? ''} />
                        </Group>
                        <Group grow>
                            <TextInput label="Payroll Period" readOnly value={details?.scPayrollPeriod ?? ''} />
                            <TextInput label="Previous Schedule" readOnly value={details?.scPreviousSched ?? ''} />
                            <TextInput label="Requested Schedule" readOnly value={details?.scSchedule ?? ''} />
                        </Group>
                        <Textarea label="Reason" readOnly autosize minRows={2} value={details?.scReason ?? ''} />
                        <TextInput label="Status" readOnly value={details?.r_status ?? ''} />
                    </div>
                )}
                <ApprovalWizard steps={formData?.wizard?.rows} />
            </Modal>
        </>
    );
};

export default SCApplicationHistoryTable;
