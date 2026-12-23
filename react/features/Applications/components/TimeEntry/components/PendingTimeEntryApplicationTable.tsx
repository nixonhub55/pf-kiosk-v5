import { useEffect, useMemo, useState } from 'react';

import { ActionIcon, Alert, Button, Group, Modal, TextInput } from '@mantine/core';
import { useForm } from '@mantine/form';
import { useDisclosure } from '@mantine/hooks';
import { IconCheckFilled, IconEdit, IconInfoCircle, IconPlus, IconSearch, IconTrash, IconX } from '@tabler/icons-react';
import toast from 'react-hot-toast';

import { createTableResource } from '@common/helpers';

import TimeEntryApplicationForm from '@features/Applications/components/TimeEntry/components/TimeEntryApplicationForm';
import { parseSPErrorMessage } from '@features/Applications/components/TimeEntry/services';
import { useTimeEntryStore } from '@features/Applications/components/TimeEntry/store';
import type {
    TimeEntryApplication,
    TimeEntryFormData,
    TimeEntryFormValues,
} from '@features/Applications/components/TimeEntry/types';

import ModalTitle from '@shared/components/common/ModalTitle';
import { PaginatedTable } from '@shared/components/common/PaginatedTable';
import TableRefreshControl from '@shared/components/common/TableRefreshControl';
import { useBreakpoint } from '@shared/hooks/useBreakpoint';
import type { ModalMode } from '@shared/types';

const resource = createTableResource('Application');

const initialValues: TimeEntryFormValues = {
    appIdEnc: '0',
    teType: '',
    teTime: '00:00',
    location: '',
    teDate: null,
    reason: '',
    verify: false,
};

const parseDate = (value?: string | null): string | null => (value ? value.slice(0, 10) : null);

const PendingTimeEntryApplicationTable = () => {
    const pending = useTimeEntryStore((s) => s.pending);
    const pendingFetched = useTimeEntryStore((s) => s.pending.fetched);
    const pendingUpdatedAt = useTimeEntryStore((s) => s.pendingUpdatedAt);
    const formData = useTimeEntryStore((s) => s.formData);
    const fetchPending = useTimeEntryStore((s) => s.fetchPending);
    const fetchForm = useTimeEntryStore((s) => s.fetchForm);
    const cancelApplication = useTimeEntryStore((s) => s.cancelApplication);
    const updating = useTimeEntryStore((s) => s.updating);

    const [mode, setMode] = useState<ModalMode>(null);
    const [search, setSearch] = useState('');
    const [toDelete, setToDelete] = useState<TimeEntryApplication | null>(null);
    const [openingAdd, setOpeningAdd] = useState(false);
    const [editingId, setEditingId] = useState<string | null>(null);

    const form = useForm<TimeEntryFormValues>({
        initialValues,
        validate: {
            teType: (value) => (value ? null : 'Type is required'),
            teTime: (value) => (value ? null : 'Time is required'),
            location: (value) => (value ? null : 'Location is required'),
            teDate: (value) => (value ? null : 'Date is required'),
            reason: (value) => (value?.trim() ? null : 'Reason is required'),
        },
    });

    const [deletePrompt, { open: openDelete, close: closeDelete }] = useDisclosure(false);
    const [showModalForm, { open: openModalForm, close: closeModalForm }] = useDisclosure(false);

    useEffect(() => {
        if (pendingFetched) return;
        fetchPending().catch(() => toast.error('Failed to load time entry applications.'));
    }, [pendingFetched, fetchPending]);

    const filteredData = useMemo(() => {
        if (!search) return pending.data;

        const term = search.toLowerCase();
        return pending.data.filter((row) =>
            [row.r_appNo, row.r_id, row.teAppDate, row.teDate, row.teTime, row.teType, row.locationName, row.teReason, row.r_status]
                .some((val) => String(val ?? '').toLowerCase().includes(term))
        );
    }, [search, pending.data]);

    const setFormValues = (data: TimeEntryFormData, encId: string) => {
        const selected = data.selected_row?.rows?.[0];

        form.setValues({
            appIdEnc: encId,
            teType: selected?.teType ?? data.in_out?.rows?.[0]?.val ?? '',
            teTime: (selected?.teTime ?? '00:00').slice(0, 5),
            location: selected?.location ?? data.locations?.rows?.[0]?.locationCode ?? '',
            teDate: parseDate(selected?.teDate),
            reason: selected?.teReason ?? '',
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
            toast.error('Failed to load the time entry form.');
        } finally {
            setOpeningAdd(false);
        }
    };

    const handleEdit = async (row: TimeEntryApplication) => {
        if (!row.enc_id) return;

        setEditingId(row.enc_id);
        try {
            const data = await fetchForm(row.enc_id);
            setFormValues(data, row.enc_id);
            setMode('edit');
            openModalForm();
        } catch {
            toast.error('Failed to load the time entry form.');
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
        { key: 'r_appNo', label: 'App #' },
        { key: 'r_id', label: 'ID' },
        { key: 'teAppDate', label: 'Application Date' },
        { key: 'teDate', label: 'Date' },
        { key: 'teTime', label: 'Time' },
        { key: 'teType', label: 'Type' },
        { key: 'locationName', label: 'Location' },
        { key: 'teReason', label: 'Remarks' },
        { key: 'r_status', label: 'Status' },
        {
            key: 'actions',
            label: 'Actions',
            render: (row: TimeEntryApplication) => (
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
                        onRefresh={() => fetchPending().catch(() => toast.error('Failed to load time entry applications.'))}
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
                    Are you sure you want to cancel application #<b>{toDelete?.teAppNo}</b>? This action cannot be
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
                title={<ModalTitle mode={mode} title={`Time Entry ${resource.name}`} />}
                opened={showModalForm}
                onClose={closeModalForm}
                withCloseButton={false}
                size={700}
                centered
            >
                <TimeEntryApplicationForm mode={mode} onClose={closeModalForm} form={form} formData={formData} />
            </Modal>
        </>
    );
};

export default PendingTimeEntryApplicationTable;
