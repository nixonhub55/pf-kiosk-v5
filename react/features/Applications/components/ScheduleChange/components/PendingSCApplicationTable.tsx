import { useEffect, useMemo, useState } from 'react';

import { ActionIcon, Alert, Button, Group, Modal, TextInput } from '@mantine/core';
import { useForm } from '@mantine/form';
import { useDisclosure } from '@mantine/hooks';
import { IconCheckFilled, IconEdit, IconInfoCircle, IconSearch, IconTrash, IconX } from '@tabler/icons-react';
import toast from 'react-hot-toast';

import { createTableResource } from '@common/helpers';

import SCApplicationForm from '@features/Applications/components/ScheduleChange/components/SCApplicationForm';
import { parseSPErrorMessage } from '@features/Applications/components/ScheduleChange/services';
import { useScheduleChangeStore } from '@features/Applications/components/ScheduleChange/store';
import type {
    ScheduleChangeApplication,
    ScheduleChangeFormData,
    ScheduleChangeFormValues,
} from '@features/Applications/components/ScheduleChange/types';

import ModalTitle from '@shared/components/common/ModalTitle';
import { PaginatedTable } from '@shared/components/common/PaginatedTable';
import TableRefreshControl from '@shared/components/common/TableRefreshControl';
import { useBreakpoint } from '@shared/hooks/useBreakpoint';

const resource = createTableResource('Application');

const initialValues: ScheduleChangeFormValues = {
    appIdEnc: '0',
    scSchedule: '0',
    reason: '',
    verify: false,
};

const PendingSCApplicationTable = () => {
    const pending = useScheduleChangeStore((s) => s.pending);
    const pendingFetched = useScheduleChangeStore((s) => s.pending.fetched);
    const pendingUpdatedAt = useScheduleChangeStore((s) => s.pendingUpdatedAt);
    const formData = useScheduleChangeStore((s) => s.formData);
    const fetchPending = useScheduleChangeStore((s) => s.fetchPending);
    const fetchForm = useScheduleChangeStore((s) => s.fetchForm);
    const cancelApplication = useScheduleChangeStore((s) => s.cancelApplication);
    const updating = useScheduleChangeStore((s) => s.updating);
    const [search, setSearch] = useState('');
    const [toDelete, setToDelete] = useState<ScheduleChangeApplication | null>(null);
    const [editingId, setEditingId] = useState<string | null>(null);

    const form = useForm<ScheduleChangeFormValues>({
        initialValues,
        validate: {
            scSchedule: (value) => (value && value !== '0' ? null : 'Requested schedule is required'),
        },
    });

    const [deletePrompt, { open: openDelete, close: closeDelete }] = useDisclosure(false);
    const [showModalForm, { open: openModalForm, close: closeModalForm }] = useDisclosure(false);

    useEffect(() => {
        if (pendingFetched) return;
        fetchPending().catch(() => toast.error('Failed to load schedule change applications.'));
    }, [pendingFetched, fetchPending]);

    const filteredData = useMemo(() => {
        if (!search) return pending.data;

        const term = search.toLowerCase();
        return pending.data.filter((row) =>
            [row.scAppNo, row.scID, row.scName, row.scAppDate, row.scPreviousSched, row.scSchedule, row.r_status]
                .some((val) => String(val ?? '').toLowerCase().includes(term))
        );
    }, [search, pending.data]);

    const setFormValues = (data: ScheduleChangeFormData, encId: string) => {
        const selected = data.sched_details?.rows?.[0];

        form.setValues({
            appIdEnc: encId,
            scSchedule: selected?.scSchedule ?? '0',
            reason: selected?.scReason ?? '',
            verify: false,
        });
    };

    const handleEdit = async (row: ScheduleChangeApplication) => {
        if (!row.enc_id) return;

        setEditingId(row.enc_id);
        try {
            const data = await fetchForm(row.enc_id);
            setFormValues(data, row.enc_id);
            openModalForm();
        } catch {
            toast.error('Failed to load the schedule change form.');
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
        { key: 'scAppNo', label: 'App #' },
        { key: 'scID', label: 'Emp ID' },
        { key: 'scName', label: 'Employee Name' },
        { key: 'scAppDate', label: 'App Date' },
        { key: 'scPreviousSched', label: 'Previous Schedule' },
        { key: 'scSchedule', label: 'Requested Schedule' },
        { key: 'r_status', label: 'Status' },
        {
            key: 'actions',
            label: 'Actions',
            render: (row: ScheduleChangeApplication) => (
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
                            fetchPending().catch(() => toast.error('Failed to load schedule change applications.'))
                        }
                    />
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
                    Are you sure you want to cancel application #<b>{toDelete?.scAppNo}</b>? This action cannot be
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
                title={<ModalTitle mode="edit" title={`Schedule Change ${resource.name}`} />}
                opened={showModalForm}
                onClose={closeModalForm}
                withCloseButton={false}
                size={700}
                centered
            >
                <SCApplicationForm onClose={closeModalForm} form={form} formData={formData} />
            </Modal>
        </>
    );
};

export default PendingSCApplicationTable;
