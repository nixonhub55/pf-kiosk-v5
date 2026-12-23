import { useEffect, useMemo, useState } from 'react';

import { ActionIcon, Alert, Button, Group, Modal, Text, TextInput } from '@mantine/core';
import { useForm } from '@mantine/form';
import { useDisclosure } from '@mantine/hooks';
import { IconCheckFilled, IconEdit, IconInfoCircle, IconPlus, IconSearch, IconTrash, IconX } from '@tabler/icons-react';
import toast from 'react-hot-toast';

import { createTableResource } from '@common/helpers';

import OTApplicationForm from '@features/Applications/components/Overtime/components/OTApplicationForm';
import { parseSPErrorMessage } from '@features/Applications/components/Overtime/services';
import { useOvertimeStore } from '@features/Applications/components/Overtime/store';
import type {
    OvertimeApplication,
    OvertimeFormData,
    OvertimeFormValues,
} from '@features/Applications/components/Overtime/types';

import ModalTitle from '@shared/components/common/ModalTitle';
import { PaginatedTable } from '@shared/components/common/PaginatedTable';
import TableRefreshControl from '@shared/components/common/TableRefreshControl';
import { useBreakpoint } from '@shared/hooks/useBreakpoint';
import type { ModalMode } from '@shared/types';

const resource = createTableResource('Application');

const initialValues: OvertimeFormValues = {
    appIdEnc: '0',
    otType: '',
    location: '',
    otDate: null,
    otFrom: null,
    otTo: null,
    otBreak: '00:00',
    otTimeFrom: '00:00',
    otTimeTo: '00:00',
    reason: '',
    verify: false,
};

const toDateValue = (value?: string | null): string | null => (value ? value.slice(0, 10) : null);
const toTimeValue = (value?: string | null): string => (value ? value.slice(0, 5) : '00:00');

const PendingOTApplicationTable = () => {
    const pending = useOvertimeStore((s) => s.pending);
    const pendingFetched = useOvertimeStore((s) => s.pending.fetched);
    const pendingUpdatedAt = useOvertimeStore((s) => s.pendingUpdatedAt);
    const formData = useOvertimeStore((s) => s.formData);
    const fetchPending = useOvertimeStore((s) => s.fetchPending);
    const fetchForm = useOvertimeStore((s) => s.fetchForm);
    const cancelApplication = useOvertimeStore((s) => s.cancelApplication);
    const updating = useOvertimeStore((s) => s.updating);

    const [mode, setMode] = useState<ModalMode>(null);
    const [search, setSearch] = useState('');
    const [toDelete, setToDelete] = useState<OvertimeApplication | null>(null);
    const [openingAdd, setOpeningAdd] = useState(false);
    const [editingId, setEditingId] = useState<string | null>(null);

    const form = useForm<OvertimeFormValues>({
        initialValues,
        validate: {
            otType: (value) => (value ? null : 'Overtime type is required'),
            location: (value) => (value ? null : 'Location is required'),
            otDate: (value) => (value ? null : 'Overtime date is required'),
            otFrom: (value) => (value ? null : 'From date is required'),
            otTo: (value) => (value ? null : 'To date is required'),
            otTimeFrom: (value) => (value ? null : 'From time is required'),
            otTimeTo: (value) => (value ? null : 'To time is required'),
            reason: (value) => (value?.trim() ? null : 'Remarks is required'),
        },
    });

    const [deletePrompt, { open: openDelete, close: closeDelete }] = useDisclosure(false);
    const [showModalForm, { open: openModalForm, close: closeModalForm }] = useDisclosure(false);

    useEffect(() => {
        if (pendingFetched) return;
        fetchPending().catch(() => toast.error('Failed to load overtime applications.'));
    }, [pendingFetched, fetchPending]);

    const filteredData = useMemo(() => {
        if (!search) return pending.data;

        const term = search.toLowerCase();
        return pending.data.filter((row) =>
            [row.otAppNo, row.otAppDate, row.otDate, row.otName, row.otCosCenter, row.department, row.otType, row.otTimeFrom, row.otTimeTo, row.otReason, row.r_status]
                .some((val) => String(val ?? '').toLowerCase().includes(term))
        );
    }, [search, pending.data]);

    const setFormValues = (data: OvertimeFormData, encId: string) => {
        const selected = data.overtime?.rows?.[0];
        // Lookup rows may start with a blank option; prefer the first real value.
        const firstType = data.ot_types?.rows?.find((row) => row.val)?.val ?? '';
        const firstLocation = data.locations?.rows?.find((row) => row.locationCode)?.locationCode ?? '';

        form.setValues({
            appIdEnc: encId,
            otType: selected?.otType ?? firstType,
            location: selected?.location ?? firstLocation,
            otDate: toDateValue(selected?.otDate),
            otFrom: toDateValue(selected?.otFrDate),
            otTo: toDateValue(selected?.otToDate),
            otBreak: toTimeValue(selected?.otBreak),
            otTimeFrom: toTimeValue(selected?.otTimeFrom),
            otTimeTo: toTimeValue(selected?.otTimeTo),
            reason: selected?.otReason ?? '',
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
            toast.error('Failed to load the overtime form.');
        } finally {
            setOpeningAdd(false);
        }
    };

    const handleEdit = async (row: OvertimeApplication) => {
        if (!row.enc_id) return;

        setEditingId(row.enc_id);
        try {
            const data = await fetchForm(row.enc_id);
            setFormValues(data, row.enc_id);
            setMode('edit');
            openModalForm();
        } catch {
            toast.error('Failed to load the overtime form.');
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
        { key: 'otAppNo', label: 'App #' },
        { key: 'otAppDate', label: 'App Date' },
        { key: 'otDate', label: 'OT Date' },
        { key: 'otName', label: 'Name' },
        { key: 'otCosCenter', label: 'Cost Center' },
        { key: 'department', label: 'Department' },
        { key: 'otType', label: 'Type' },
        {
            key: 'otTimeFrom',
            label: 'Time',
            render: (row: OvertimeApplication) => (
                <Text size="sm" style={{ whiteSpace: 'nowrap' }}>
                    {row.otTimeFrom} - {row.otTimeTo}
                </Text>
            ),
        },
        { key: 'otReason', label: 'Reason' },
        { key: 'r_status', label: 'Status' },
        {
            key: 'actions',
            label: 'Actions',
            render: (row: OvertimeApplication) => (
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
                        onRefresh={() => fetchPending().catch(() => toast.error('Failed to load overtime applications.'))}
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
                    Are you sure you want to cancel this request ID:<b>{toDelete?.otAppNo}</b>? This action cannot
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
                title={<ModalTitle mode={mode} title={`Overtime ${resource.name}`} />}
                opened={showModalForm}
                onClose={closeModalForm}
                withCloseButton={false}
                size={700}
                centered
            >
                <OTApplicationForm mode={mode} onClose={closeModalForm} form={form} formData={formData} />
            </Modal>
        </>
    );
};

export default PendingOTApplicationTable;
