import { useEffect, useMemo, useState } from 'react';

import { Button, Group, Loader, Modal, Textarea,TextInput } from '@mantine/core';
import { IconArrowRight, IconSearch } from '@tabler/icons-react';
import toast from 'react-hot-toast';

import { createTableResource } from '@common/helpers';

import ApplicationFilter from '@features/Applications/components/ApplicationFilter';
import { useOvertimeStore } from '@features/Applications/components/Overtime/store';
import type { OvertimeApplication } from '@features/Applications/components/Overtime/types';

import { ApprovalWizard } from '@shared/components/common/ApprovalWizard';
import ModalTitle from '@shared/components/common/ModalTitle';
import { PaginatedTable } from '@shared/components/common/PaginatedTable';
import TableRefreshControl from '@shared/components/common/TableRefreshControl';
import { useBreakpoint } from '@shared/hooks/useBreakpoint';

const resource = createTableResource('Application');

const OTApplicationHistoryTable = () => {
    const history = useOvertimeStore((s) => s.history);
    const historyFetched = useOvertimeStore((s) => s.history.fetched);
    const historyUpdatedAt = useOvertimeStore((s) => s.historyUpdatedAt);
    const statusOptions = useOvertimeStore((s) => s.statusOptions);
    const formData = useOvertimeStore((s) => s.formData);
    const fetchHistory = useOvertimeStore((s) => s.fetchHistory);
    const fetchStatusOptions = useOvertimeStore((s) => s.fetchStatusOptions);
    const fetchForm = useOvertimeStore((s) => s.fetchForm);

    const [search, setSearch] = useState('');
    const [filters, setFilters] = useState<{
        dateFrom: string | null;
        dateTo: string | null;
        status: string | null;
    }>({ dateFrom: null, dateTo: null, status: null });
    const [toView, setToView] = useState<OvertimeApplication | null>(null);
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
            .catch(() => toast.error('Failed to load overtime history.'));
    }, [historyFetched, fetchHistory, fetchStatusOptions]);

    const filteredData = useMemo(() => {
        if (!search) return history.data;

        const term = search.toLowerCase();
        return history.data.filter((row) =>
            [row.otAppNo, row.otReqDate ?? row.otAppDate, row.otDate, row.otName, row.otCosCenter, row.department, row.otType, row.r_status].some(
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
            toast.error('Failed to load overtime history.');
        }
    };

    const handleView = async (row: OvertimeApplication) => {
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

    const details = formData?.overtime?.rows?.[0] ?? toView;

    const columns = [
        { key: 'otAppNo', label: 'App #' },
        {
            key: 'otReqDate',
            label: 'App Date',
            render: (row: OvertimeApplication) => row.otReqDate ?? row.otAppDate ?? '',
        },
        { key: 'otDate', label: 'OT Date' },
        { key: 'otName', label: 'Name' },
        { key: 'otCosCenter', label: 'Cost Center' },
        { key: 'department', label: 'Department' },
        { key: 'otType', label: 'Type' },
        { key: 'r_status', label: 'Status' },
        {
            key: 'actions',
            label: 'Actions',
            render: (row: OvertimeApplication) => (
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
                title={<ModalTitle title="Overtime Application Details" />}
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
                            <TextInput label="Application Number" readOnly value={details?.otAppNo ?? ''} />
                            <TextInput label="Application Date" readOnly value={details?.otAppDate ?? ''} />
                            <TextInput label="Cost Center" readOnly value={details?.otCosCenter ?? ''} />
                        </Group>
                        <Group grow>
                            <TextInput label="Employee Name" readOnly value={details?.otName ?? ''} />
                            <TextInput label="Department" readOnly value={details?.department ?? ''} />
                        </Group>
                        <Group grow>
                            <TextInput label="Overtime Date" readOnly value={details?.otDate ?? ''} />
                            <TextInput label="Type" readOnly value={details?.otType ?? ''} />
                            <TextInput
                                label="Time"
                                readOnly
                                value={`${details?.otTimeFrom ?? ''} - ${details?.otTimeTo ?? ''}`}
                            />
                        </Group>
                        <Group grow>
                            <TextInput label="From Date" readOnly value={details?.otFrDate ?? ''} />
                            <TextInput label="To Date" readOnly value={details?.otToDate ?? ''} />
                            <TextInput label="Total Time" readOnly value={details?.otTotHours ?? ''} />
                        </Group>
                        <Textarea label="Reason" readOnly autosize minRows={2} value={details?.otReason ?? ''} />
                        <TextInput label="Status" readOnly value={details?.r_status ?? ''} />
                    </div>
                )}
                <ApprovalWizard steps={formData?.wizard?.rows} />
            </Modal>
        </>
    );
};

export default OTApplicationHistoryTable;
