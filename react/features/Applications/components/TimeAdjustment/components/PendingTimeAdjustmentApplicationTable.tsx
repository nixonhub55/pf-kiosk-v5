import { useEffect, useMemo, useState } from 'react';

import { ActionIcon, Alert, Button, Group, Modal, TextInput } from '@mantine/core';
import { useForm } from '@mantine/form';
import { useDisclosure } from '@mantine/hooks';
import { IconCheckFilled, IconEdit, IconInfoCircle, IconPlus, IconSearch, IconTrash, IconX } from '@tabler/icons-react';
import toast from 'react-hot-toast';

import { createTableResource } from '@common/helpers';

import TimeAdjustmentApplicationForm from '@features/Applications/components/TimeAdjustment/components/TimeAdjustmentApplicationForm';
import { parseSPErrorMessage } from '@features/Applications/components/TimeAdjustment/services';
import { useTimeAdjustmentStore } from '@features/Applications/components/TimeAdjustment/store';
import type {
    TimeAdjustmentApplication,
    TimeAdjustmentFormData,
    TimeAdjustmentFormValues,
} from '@features/Applications/components/TimeAdjustment/types';

import ModalTitle from '@shared/components/common/ModalTitle';
import { PaginatedTable } from '@shared/components/common/PaginatedTable';
import TableRefreshControl from '@shared/components/common/TableRefreshControl';
import { useBreakpoint } from '@shared/hooks/useBreakpoint';
import type { ModalMode } from '@shared/types';

const resource = createTableResource('Application');

const initialValues: TimeAdjustmentFormValues = {
    appIdEnc: '0',
    taDate: null,
    taType: '',
    location: '',
    taTime: '00:00',
    reason: '',
    verify: false,
};

const toDateValue = (value?: string | null): string | null => (value ? value.slice(0, 10) : null);
const toTimeValue = (value?: string | null): string => (value ? value.slice(0, 5) : '00:00');

const PendingTimeAdjustmentApplicationTable = () => {
    const pending = useTimeAdjustmentStore((s) => s.pending);
    const pendingFetched = useTimeAdjustmentStore((s) => s.pending.fetched);
    const pendingUpdatedAt = useTimeAdjustmentStore((s) => s.pendingUpdatedAt);
    const formData = useTimeAdjustmentStore((s) => s.formData);
    const fetchPending = useTimeAdjustmentStore((s) => s.fetchPending);
    const fetchForm = useTimeAdjustmentStore((s) => s.fetchForm);
    const cancelApplication = useTimeAdjustmentStore((s) => s.cancelApplication);
    const updating = useTimeAdjustmentStore((s) => s.updating);

    const [mode, setMode] = useState<ModalMode>(null);
    const [search, setSearch] = useState('');
    const [toDelete, setToDelete] = useState<TimeAdjustmentApplication | null>(null);
    const [openingAdd, setOpeningAdd] = useState(false);
    const [editingId, setEditingId] = useState<string | null>(null);

    const form = useForm<TimeAdjustmentFormValues>({
        initialValues,
        validate: {
            taDate: (value) => (value ? null : 'Adjustment date is required'),
            taType: (value) => (value ? null : 'Adjustment type is required'),
            location: (value) => (value ? null : 'Location is required'),
            taTime: (value) => (value ? null : 'Time is required'),
            reason: (value) => (value?.trim() ? null : 'Reason is required'),
        },
    });

    const [deletePrompt, { open: openDelete, close: closeDelete }] = useDisclosure(false);
    const [showModalForm, { open: openModalForm, close: closeModalForm }] = useDisclosure(false);

    useEffect(() => {
        if (pendingFetched) return;
        fetchPending().catch(() => toast.error('Failed to load time adjustment applications.'));
    }, [pendingFetched, fetchPending]);

    const filteredData = useMemo(() => {
        if (!search) return pending.data;

        const term = search.toLowerCase();
        return pending.data.filter((row) =>
            [row.taAppNo, row.taAppDate, row.taDate, row.taTime, row.taType, row.taReason, row.taRemarks, row.r_status]
                .some((val) => String(val ?? '').toLowerCase().includes(term))
        );
    }, [search, pending.data]);

    const setFormValues = (data: TimeAdjustmentFormData, encId: string) => {
        const selected = data.selected_row?.rows?.[0];
        // Lookup rows may start with a blank option; prefer the first real value.
        const firstType = data.in_out?.rows?.find((row) => row.val)?.val ?? '';
        const firstLocation = data.locations?.rows?.find((row) => row.locationCode)?.locationCode ?? '';

        form.setValues({
            appIdEnc: encId,
            taDate: toDateValue(selected?.taDate),
            taType: selected?.taType ?? firstType,
            location: selected?.location ?? firstLocation,
            taTime: toTimeValue(selected?.taTime),
            reason: selected?.taReason ?? '',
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
            toast.error('Failed to load the time adjustment form.');
        } finally {
            setOpeningAdd(false);
        }
    };

    const handleEdit = async (row: TimeAdjustmentApplication) => {
        if (!row.enc_id) return;

        setEditingId(row.enc_id);
        try {
            const data = await fetchForm(row.enc_id);
            setFormValues(data, row.enc_id);
            setMode('edit');
            openModalForm();
        } catch {
            toast.error('Failed to load the time adjustment form.');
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
        { key: 'taAppNo', label: 'App #' },
        { key: 'taAppDate', label: 'App Date' },
        { key: 'taDate', label: 'Time Adjustment Date' },
        { key: 'taTime', label: 'Time Adjustment' },
        { key: 'taType', label: 'Type' },
        { key: 'taReason', label: 'Reason' },
        { key: 'taRemarks', label: 'Remarks' },
        { key: 'r_status', label: 'Status' },
        {
            key: 'actions',
            label: 'Actions',
            render: (row: TimeAdjustmentApplication) => (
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
                        onRefresh={() =>
                            fetchPending().catch(() => toast.error('Failed to load time adjustment applications.'))
                        }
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
                    Are you sure you want to cancel application #<b>{toDelete?.taAppNo}</b>? This action cannot be
                    undone.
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
                title={<ModalTitle mode={mode} title={`Time Adjustment ${resource.name}`} />}
                opened={showModalForm}
                onClose={closeModalForm}
                withCloseButton={false}
                size={700}
                centered
            >
                <TimeAdjustmentApplicationForm mode={mode} onClose={closeModalForm} form={form} formData={formData} />
            </Modal>
        </>
    );
};

export default PendingTimeAdjustmentApplicationTable;
