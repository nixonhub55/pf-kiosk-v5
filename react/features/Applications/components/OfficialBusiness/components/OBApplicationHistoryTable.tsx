import { useEffect, useMemo, useState } from 'react';

import { Button, Group, Loader, Modal, Textarea,TextInput } from '@mantine/core';
import { IconArrowRight, IconSearch } from '@tabler/icons-react';
import toast from 'react-hot-toast';

import { createTableResource } from '@common/helpers';

import ApplicationFilter from '@features/Applications/components/ApplicationFilter';
import { useOfficialBusinessStore } from '@features/Applications/components/OfficialBusiness/store';
import type { OfficialBusinessApplication } from '@features/Applications/components/OfficialBusiness/types';

import { ApprovalWizard } from '@shared/components/common/ApprovalWizard';
import ModalTitle from '@shared/components/common/ModalTitle';
import { PaginatedTable } from '@shared/components/common/PaginatedTable';
import TableRefreshControl from '@shared/components/common/TableRefreshControl';
import { useBreakpoint } from '@shared/hooks/useBreakpoint';

const resource = createTableResource('Application');

const OBApplicationHistoryTable = () => {
    const history = useOfficialBusinessStore((s) => s.history);
    const historyFetched = useOfficialBusinessStore((s) => s.history.fetched);
    const historyUpdatedAt = useOfficialBusinessStore((s) => s.historyUpdatedAt);
    const statusOptions = useOfficialBusinessStore((s) => s.statusOptions);
    const formData = useOfficialBusinessStore((s) => s.formData);
    const fetchHistory = useOfficialBusinessStore((s) => s.fetchHistory);
    const fetchStatusOptions = useOfficialBusinessStore((s) => s.fetchStatusOptions);
    const fetchForm = useOfficialBusinessStore((s) => s.fetchForm);

    const [search, setSearch] = useState('');
    const [filters, setFilters] = useState<{
        dateFrom: string | null;
        dateTo: string | null;
        status: string | null;
    }>({ dateFrom: null, dateTo: null, status: null });
    const [toView, setToView] = useState<OfficialBusinessApplication | null>(null);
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
            .catch(() => toast.error('Failed to load official business history.'));
    }, [historyFetched, fetchHistory, fetchStatusOptions]);

    const filteredData = useMemo(() => {
        if (!search) return history.data;

        const term = search.toLowerCase();
        return history.data.filter((row) =>
            [row.obAppNo, row.obID, row.obName, row.obAppDate, row.obDate, row.obType, row.r_status].some((val) =>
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
            toast.error('Failed to load official business history.');
        }
    };

    const handleView = async (row: OfficialBusinessApplication) => {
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
    const detailDays = formData?.officialbusinesslist?.rows ?? [];

    const columns = [
        { key: 'obAppNo', label: 'App #' },
        { key: 'obID', label: 'Emp ID' },
        { key: 'obName', label: 'Employee Name' },
        { key: 'obAppDate', label: 'App Date' },
        { key: 'obDate', label: 'OB Date' },
        { key: 'obType', label: 'Type' },
        { key: 'r_status', label: 'Status' },
        {
            key: 'actions',
            label: 'Actions',
            render: (row: OfficialBusinessApplication) => (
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
                title={<ModalTitle title="Official Business Application Details" />}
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
                            <TextInput label="Application Number" readOnly value={details?.obAppNo ?? ''} />
                            <TextInput label="Application Date" readOnly value={details?.obAppDate ?? ''} />
                            <TextInput label="Cost Center" readOnly value={details?.obCosCenter ?? ''} />
                        </Group>
                        <Group grow>
                            <TextInput label="Employee ID" readOnly value={details?.obID ?? ''} />
                            <TextInput label="Employee Name" readOnly value={details?.obName ?? ''} />
                            <TextInput label="Department" readOnly value={details?.department ?? ''} />
                        </Group>
                        <Group grow>
                            <TextInput label="Type" readOnly value={details?.obType ?? ''} />
                            <TextInput
                                label="Date"
                                readOnly
                                value={`${details?.obDateFrom ?? ''} to ${details?.obDateTo ?? ''}`}
                            />
                            <TextInput label="Status" readOnly value={details?.r_status ?? ''} />
                        </Group>
                        <Textarea label="Reason" readOnly autosize minRows={2} value={details?.obReason ?? ''} />
                        {detailDays.length > 0 && (
                            <div>
                                {detailDays.map((day, index) => (
                                    <TextInput
                                        key={index}
                                        label={`Day ${index + 1}`}
                                        readOnly
                                        value={`${day.obLstDate ?? ''} (${day.obLstTimeFrom ?? ''} - ${day.obLstTimeTo ?? ''}) ${day.locationName ?? day.obLocation ?? ''}`}
                                    />
                                ))}
                            </div>
                        )}
                    </div>
                )}
                <ApprovalWizard steps={formData?.wizard?.rows} />
            </Modal>
        </>
    );
};

export default OBApplicationHistoryTable;
