import { useEffect, useMemo, useState } from 'react';

import { Alert, Button, Group, Loader, Modal, Text, Textarea, TextInput } from '@mantine/core';
import { IconArrowRight, IconSearch } from '@tabler/icons-react';
import toast from 'react-hot-toast';

import api from '@app/apiClient';
import { createTableResource } from '@common/helpers';

import ApplicationFilter from '@features/Applications/components/ApplicationFilter';
import { useLeaveStore } from '@features/Applications/components/Leave/store';
import type { LeaveApplication } from '@features/Applications/components/Leave/types';

import { ApprovalWizard } from '@shared/components/common/ApprovalWizard';
import ModalTitle from '@shared/components/common/ModalTitle';
import { PaginatedTable } from '@shared/components/common/PaginatedTable';
import TableRefreshControl from '@shared/components/common/TableRefreshControl';
import { useBreakpoint } from '@shared/hooks/useBreakpoint';

const resource = createTableResource('Application');

const LeaveApplicationHistoryTable = () => {
    const history = useLeaveStore((s) => s.history);
    const historyFetched = useLeaveStore((s) => s.history.fetched);
    const historyUpdatedAt = useLeaveStore((s) => s.historyUpdatedAt);
    const statusOptions = useLeaveStore((s) => s.statusOptions);
    const formData = useLeaveStore((s) => s.formData);
    const fetchHistory = useLeaveStore((s) => s.fetchHistory);
    const fetchStatusOptions = useLeaveStore((s) => s.fetchStatusOptions);
    const fetchForm = useLeaveStore((s) => s.fetchForm);

    const [search, setSearch] = useState('');
    const [filters, setFilters] = useState<{
        dateFrom: string | null;
        dateTo: string | null;
        status: string | null;
    }>({ dateFrom: null, dateTo: null, status: null });
    const [toView, setToView] = useState<LeaveApplication | null>(null);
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
            .catch(() => toast.error('Failed to load leave history.'));
    }, [historyFetched, fetchHistory, fetchStatusOptions]);

    const filteredData = useMemo(() => {
        if (!search) return history.data;

        const term = search.toLowerCase();
        return history.data.filter((row) =>
            [row.laAppNo, row.laID, row.laName, row.laAppDate, row.laDateFrom, row.laDateTo, row.laType, row.laTotalDays, row.laReason, row.r_status]
                .some((val) => String(val ?? '').toLowerCase().includes(term))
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
            toast.error('Failed to load leave history.');
        }
    };

    const handleView = async (row: LeaveApplication) => {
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

    const [cancelOpen, setCancelOpen] = useState(false);
    const [cancelReason, setCancelReason] = useState('');
    const [cancelling, setCancelling] = useState(false);
    const [cancelError, setCancelError] = useState('');

    const cancelLeave = async () => {
        if (!toView?.enc_id) return;
        setCancelling(true);
        setCancelError('');
        try {
            const { data } = await api.post<{ num: number }>('/api/applications/leave/cancel-approved', {
                id: toView.enc_id,
                remarks: cancelReason,
            });
            if (data.num !== 0) {
                setCancelError('The leave request could not be cancelled.');
                return;
            }
            toast.success('Leave cancelled.');
            setCancelOpen(false);
            setToView(null);
            await handleApplyFilter();
        } catch (error: any) {
            setCancelError(error?.response?.data?.message ?? 'The leave request could not be cancelled.');
        } finally {
            setCancelling(false);
        }
    };

    const details = formData?.item_detail?.rows?.[0] ?? toView;
    const detailSchedules = formData?.sched_list?.rows ?? [];

    const columns = [
        { key: 'laAppNo', label: 'App #' },
        { key: 'laID', label: 'Employee No.' },
        { key: 'laName', label: 'Employee Name' },
        { key: 'laAppDate', label: 'App Date' },
        { key: 'laDateFrom', label: 'Date From' },
        { key: 'laDateTo', label: 'Date To' },
        { key: 'laType', label: 'Leave Type' },
        { key: 'laTotalDays', label: 'Total Leave Days' },
        { key: 'r_status', label: 'Status' },
        {
            key: 'actions',
            label: 'Actions',
            render: (row: LeaveApplication) => (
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
                title={<ModalTitle title="Leave Application Details" />}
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
                            <TextInput label="Application Number" readOnly value={details?.laAppNo ?? ''} />
                            <TextInput label="Application Date" readOnly value={details?.laAppDate ?? ''} />
                            <TextInput label="Leave Type" readOnly value={details?.laType ?? ''} />
                        </Group>
                        <Group grow>
                            <TextInput label="Employee Name" readOnly value={details?.laName ?? ''} />
                            <TextInput label="Date From" readOnly value={details?.laDateFrom ?? ''} />
                            <TextInput label="Date To" readOnly value={details?.laDateTo ?? ''} />
                        </Group>
                        <Group grow>
                            <TextInput label="Total Leave Days" readOnly value={details?.laTotalDays ?? ''} />
                            <TextInput label="Location" readOnly value={details?.locationName ?? details?.location ?? ''} />
                            <TextInput label="Status" readOnly value={details?.r_status ?? ''} />
                        </Group>
                        <Textarea label="Leave Reason" readOnly autosize minRows={2} value={details?.laReason ?? ''} />
                        {detailSchedules.length > 0 && (
                            <div>
                                <Text size="sm" fw={600} mb="xs">
                                    Schedules
                                </Text>
                                {detailSchedules.map((sched, index) => (
                                    <Text key={index} size="sm">
                                        {sched.laLstDate} — {sched.laSched}
                                    </Text>
                                ))}
                            </div>
                        )}
                    </div>
                )}
                <ApprovalWizard steps={formData?.wizard?.rows} />
                {formData?.can_cancel_approved && (
                    <Button color="red" variant="light" mt="md" onClick={() => {
                        setCancelReason('');
                        setCancelError('');
                        setCancelOpen(true);
                    }}>
                        Cancel approved leave
                    </Button>
                )}
            </Modal>
            <Modal opened={cancelOpen} onClose={() => !cancelling && setCancelOpen(false)} title="Cancel approved leave">
                {cancelError && <Alert color="red" mb="sm">{cancelError}</Alert>}
                <Textarea label="Reason for cancellation" required maxLength={100} value={cancelReason}
                    onChange={(event) => setCancelReason(event.currentTarget.value)} />
                <Button color="red" mt="md" loading={cancelling} disabled={!cancelReason.trim()} onClick={cancelLeave}>
                    Confirm cancellation
                </Button>
            </Modal>
        </>
    );
};

export default LeaveApplicationHistoryTable;
