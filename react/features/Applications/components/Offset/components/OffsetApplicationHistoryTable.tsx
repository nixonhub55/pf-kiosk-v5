import { useEffect, useMemo, useState } from 'react';

import { Button, Group, Loader, Modal, Textarea,TextInput } from '@mantine/core';
import { IconArrowRight, IconSearch } from '@tabler/icons-react';
import toast from 'react-hot-toast';

import { createTableResource } from '@common/helpers';

import ApplicationFilter from '@features/Applications/components/ApplicationFilter';
import { useOffsetStore } from '@features/Applications/components/Offset/store';
import type { OffsetApplication } from '@features/Applications/components/Offset/types';

import { ApprovalWizard } from '@shared/components/common/ApprovalWizard';
import ModalTitle from '@shared/components/common/ModalTitle';
import { PaginatedTable } from '@shared/components/common/PaginatedTable';
import TableRefreshControl from '@shared/components/common/TableRefreshControl';
import { useBreakpoint } from '@shared/hooks/useBreakpoint';

const resource = createTableResource('Application');

const OffsetApplicationHistoryTable = () => {
    const history = useOffsetStore((s) => s.history);
    const historyFetched = useOffsetStore((s) => s.history.fetched);
    const historyUpdatedAt = useOffsetStore((s) => s.historyUpdatedAt);
    const statusOptions = useOffsetStore((s) => s.statusOptions);
    const formData = useOffsetStore((s) => s.formData);
    const fetchHistory = useOffsetStore((s) => s.fetchHistory);
    const fetchStatusOptions = useOffsetStore((s) => s.fetchStatusOptions);
    const fetchForm = useOffsetStore((s) => s.fetchForm);

    const [search, setSearch] = useState('');
    const [filters, setFilters] = useState<{
        dateFrom: string | null;
        dateTo: string | null;
        status: string | null;
    }>({ dateFrom: null, dateTo: null, status: null });
    const [toView, setToView] = useState<OffsetApplication | null>(null);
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
            .catch(() => toast.error('Failed to load offset history.'));
    }, [historyFetched, fetchHistory, fetchStatusOptions]);

    const filteredData = useMemo(() => {
        if (!search) return history.data;

        const term = search.toLowerCase();
        return history.data.filter((row) =>
            [row.osAppNo, row.osID, row.osName, row.osAppDate, row.osDate, row.osReason, row.r_status].some((val) =>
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
            toast.error('Failed to load offset history.');
        }
    };

    const handleView = async (row: OffsetApplication) => {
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

    const details = formData?.app_details?.rows?.[0] ?? toView;

    const columns = [
        { key: 'osAppNo', label: 'App #' },
        { key: 'osID', label: 'Emp ID' },
        { key: 'osName', label: 'Employee Name' },
        { key: 'osAppDate', label: 'App Date' },
        { key: 'osDate', label: 'Offset Date' },
        { key: 'osReason', label: 'Reason' },
        { key: 'r_status', label: 'Status' },
        {
            key: 'actions',
            label: 'Actions',
            render: (row: OffsetApplication) => (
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
                title={<ModalTitle title="Offset Application Details" />}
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
                            <TextInput label="Application Number" readOnly value={details?.osAppNo ?? ''} />
                            <TextInput label="Application Date" readOnly value={details?.osAppDate ?? ''} />
                            <TextInput label="Cost Center" readOnly value={details?.osCosCenter ?? ''} />
                        </Group>
                        <Group grow>
                            <TextInput label="Employee ID" readOnly value={details?.osID ?? ''} />
                            <TextInput label="Employee Name" readOnly value={details?.osName ?? ''} />
                            <TextInput label="Department" readOnly value={details?.department ?? ''} />
                        </Group>
                        <Group grow>
                            <TextInput label="Offset Date From" readOnly value={details?.osDateFrom ?? ''} />
                            <TextInput label="Offset Date To" readOnly value={details?.osDateTo ?? ''} />
                            <TextInput label="Location" readOnly value={details?.locationName ?? details?.location ?? ''} />
                        </Group>
                        <Group grow>
                            <TextInput label="Time From" readOnly value={details?.osTimeFrom ?? ''} />
                            <TextInput label="Time To" readOnly value={details?.osTimeTo ?? ''} />
                        </Group>
                        <TextInput label="Reference" readOnly value={details?.osReference ?? ''} />
                        <Textarea label="Reason" readOnly autosize minRows={2} value={details?.osReason ?? ''} />
                        <TextInput label="Status" readOnly value={details?.r_status ?? ''} />
                    </div>
                )}
                <ApprovalWizard steps={formData?.wizard?.rows} />
            </Modal>
        </>
    );
};

export default OffsetApplicationHistoryTable;
