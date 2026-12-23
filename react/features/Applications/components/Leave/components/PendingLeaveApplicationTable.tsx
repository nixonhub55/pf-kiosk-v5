import { useEffect, useMemo, useState } from 'react';

import { ActionIcon, Alert, Button, Group, Modal, TextInput } from '@mantine/core';
import { useForm } from '@mantine/form';
import { useDisclosure } from '@mantine/hooks';
import { IconCheckFilled, IconEdit, IconInfoCircle, IconPlus, IconSearch, IconTrash, IconX } from '@tabler/icons-react';
import toast from 'react-hot-toast';

import { createTableResource } from '@common/helpers';

import LeaveApplicationForm from '@features/Applications/components/Leave/components/LeaveApplicationForm';
import { parseSPErrorMessage } from '@features/Applications/components/Leave/services';
import { useLeaveStore } from '@features/Applications/components/Leave/store';
import type {
    LeaveApplication,
    LeaveFormData,
    LeaveFormValues,
} from '@features/Applications/components/Leave/types';

import ModalTitle from '@shared/components/common/ModalTitle';
import { PaginatedTable } from '@shared/components/common/PaginatedTable';
import TableRefreshControl from '@shared/components/common/TableRefreshControl';
import { useBreakpoint } from '@shared/hooks/useBreakpoint';
import type { ModalMode } from '@shared/types';

const resource = createTableResource('Application');

const initialValues: LeaveFormValues = {
    appIdEnc: '0',
    leaveType: '',
    balance: '',
    location: '',
    fromDate: null,
    toDate: null,
    reason: '',
    verify: false,
};

const toDateValue = (value?: string | null): string | null => (value ? value.slice(0, 10) : null);

const PendingLeaveApplicationTable = () => {
    const pending = useLeaveStore((s) => s.pending);
    const pendingFetched = useLeaveStore((s) => s.pending.fetched);
    const pendingUpdatedAt = useLeaveStore((s) => s.pendingUpdatedAt);
    const formData = useLeaveStore((s) => s.formData);
    const fetchPending = useLeaveStore((s) => s.fetchPending);
    const fetchForm = useLeaveStore((s) => s.fetchForm);
    const cancelApplication = useLeaveStore((s) => s.cancelApplication);
    const updating = useLeaveStore((s) => s.updating);

    const [mode, setMode] = useState<ModalMode>(null);
    const [search, setSearch] = useState('');
    const [toDelete, setToDelete] = useState<LeaveApplication | null>(null);
    const [openingAdd, setOpeningAdd] = useState(false);
    const [editingId, setEditingId] = useState<string | null>(null);

    const form = useForm<LeaveFormValues>({
        initialValues,
        validate: {
            leaveType: (value) => (value ? null : 'Leave type is required'),
            location: (value) => (value ? null : 'Location is required'),
            fromDate: (value) => (value ? null : 'From date is required'),
            toDate: (value) => (value ? null : 'To date is required'),
            reason: (value) => (value?.trim() ? null : 'Reason is required'),
        },
    });

    const [deletePrompt, { open: openDelete, close: closeDelete }] = useDisclosure(false);
    const [showModalForm, { open: openModalForm, close: closeModalForm }] = useDisclosure(false);

    useEffect(() => {
        if (pendingFetched) return;
        fetchPending().catch(() => toast.error('Failed to load leave applications.'));
    }, [pendingFetched, fetchPending]);

    const filteredData = useMemo(() => {
        if (!search) return pending.data;

        const term = search.toLowerCase();
        return pending.data.filter((row) =>
            [row.laAppNo, row.laAppDate, row.laName, row.laDateFrom, row.laDateTo, row.laType, row.laTotalDays, row.laReason, row.r_status ?? row.r_decision]
                .some((val) => String(val ?? '').toLowerCase().includes(term))
        );
    }, [search, pending.data]);

    const setFormValues = (data: LeaveFormData, encId: string) => {
        const selected = data.item_detail?.rows?.[0];
        // Lookup rows may start with a blank option; prefer the first real value.
        const firstType = data.leave_type?.rows?.find((row) => row.leaveCode)?.leaveCode ?? '';
        const firstLocation = data.locations?.rows?.find((row) => row.locationCode)?.locationCode ?? '';

        form.setValues({
            appIdEnc: encId,
            leaveType: selected?.laType ?? firstType,
            balance: selected?.laBalance ?? '',
            location: selected?.location ?? firstLocation,
            fromDate: toDateValue(selected?.laDateFrom),
            toDate: toDateValue(selected?.laDateTo),
            reason: selected?.laReason ?? '',
            verify: false,
        });
    };

    const handleAdd = async () => {
        setOpeningAdd(true);
        try {
            const data = await fetchForm('0');
            setFormValues(data, '0');
            setMode('add');
            openModalForm();
        } catch {
            toast.error('Failed to load the leave form.');
        } finally {
            setOpeningAdd(false);
        }
    };

    const handleEdit = async (row: LeaveApplication) => {
        if (!row.enc_id) return;

        setEditingId(row.enc_id);
        try {
            const data = await fetchForm(row.enc_id);
            setFormValues(data, row.enc_id);
            setMode('edit');
            openModalForm();
        } catch {
            toast.error('Failed to load the leave form.');
        } finally {
            setEditingId(null);
        }
    };

    const handleDelete = async () => {
        if (!toDelete?.enc_id || updating) return;

        try {
            const result = await cancelApplication(toDelete.enc_id);

            if (result.num !== 0) {
                toast.error(parseSPErrorMessage(result));
            } else {
                toast.success(`${resource.name} cancelled successfully`);
            }
        } catch {
            toast.error(`Failed to cancel ${resource.lower}. Please try again.`);
        } finally {
            closeDelete();
            setToDelete(null);
        }
    };

    const columns = [
        { key: 'laAppNo', label: 'App #' },
        { key: 'laAppDate', label: 'App Date' },
        { key: 'laName', label: 'Employee Name' },
        { key: 'laDateFrom', label: 'Date From' },
        { key: 'laDateTo', label: 'Date To' },
        { key: 'laType', label: 'Leave Type' },
        { key: 'laTotalDays', label: 'Total Leave Days' },
        { key: 'laReason', label: 'Leave Reason' },
        {
            key: 'r_status',
            label: 'Status',
            render: (row: LeaveApplication) => row.r_status ?? row.r_decision ?? '',
        },
        {
            key: 'actions',
            label: 'Actions',
            render: (row: LeaveApplication) => (
                <Group gap="xs">
                    <ActionIcon
                        variant="filled" color="green"
                        title="Edit"
                        loading={editingId === row.enc_id}
                        disabled={editingId !== null && editingId !== row.enc_id}
                        onClick={() => handleEdit(row)}
                    >
                        <IconEdit size={16} />
                    </ActionIcon>
                    <ActionIcon
                        variant="filled" color="red"
                        title="Delete"
                        onClick={() => {
                            setToDelete(row);
                            openDelete();
                        }}
                    >
                        <IconTrash size={16} />
                    </ActionIcon>
                </Group>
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

                <Group gap="sm">
                    <TableRefreshControl
                        lastUpdated={pendingUpdatedAt}
                        loading={pending.fetching}
                        onRefresh={() => fetchPending().catch(() => toast.error('Failed to load leave applications.'))}
                    />
                    {useBreakpoint(550) ? (
                        <Button
                            onClick={handleAdd}
                            loading={openingAdd}
                            disabled={editingId !== null}
                            rightSection={<IconPlus size={16} />}
                        >
                            Add new
                        </Button>
                    ) : (
                        <ActionIcon onClick={handleAdd} loading={openingAdd} disabled={editingId !== null}>
                            <IconPlus size={16} />
                        </ActionIcon>
                    )}
                </Group>
            </Group>

            <PaginatedTable data={filteredData} columns={columns} loading={pending.fetching} />

            <Modal
                title={<ModalTitle title={`Cancel ${resource.name}`} />}
                opened={deletePrompt}
                onClose={closeDelete}
                withCloseButton={false}
                centered
            >
                <Alert variant="light" color="yellow" title="Warning" icon={<IconInfoCircle />}>
                    Are you sure you want to cancel this request ID:<b>{toDelete?.laAppNo}</b>? This action cannot
                    be undone.
                </Alert>
                <Group className="mt-5" grow>
                    <Button
                        fullWidth
                        variant="default"
                        onClick={() => {
                            closeDelete();
                            setToDelete(null);
                        }}
                        rightSection={<IconX size={16} />}
                    >
                        Cancel
                    </Button>
                    <Button
                        fullWidth
                        color="red"
                        onClick={handleDelete}
                        loading={updating}
                        rightSection={<IconCheckFilled size={16} />}
                    >
                        Yes, I Understand
                    </Button>
                </Group>
            </Modal>

            <Modal
                title={<ModalTitle mode={mode} title={`Leave ${resource.name}`} />}
                opened={showModalForm}
                onClose={closeModalForm}
                withCloseButton={false}
                size={700}
                centered
            >
                <LeaveApplicationForm mode={mode} onClose={closeModalForm} form={form} formData={formData} />
            </Modal>
        </>
    );
};

export default PendingLeaveApplicationTable;
