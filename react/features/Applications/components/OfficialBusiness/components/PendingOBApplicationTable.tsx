import { useEffect, useMemo, useState } from 'react';

import { ActionIcon, Alert, Button, Group, Modal, TextInput } from '@mantine/core';
import { useForm } from '@mantine/form';
import { useDisclosure } from '@mantine/hooks';
import { IconCheckFilled, IconEdit, IconInfoCircle, IconPlus, IconSearch, IconTrash, IconX } from '@tabler/icons-react';
import toast from 'react-hot-toast';

import { createTableResource } from '@common/helpers';

import OBApplicationForm from '@features/Applications/components/OfficialBusiness/components/OBApplicationForm';
import { parseSPErrorMessage } from '@features/Applications/components/OfficialBusiness/services';
import { useOfficialBusinessStore } from '@features/Applications/components/OfficialBusiness/store';
import type {
    OfficialBusinessApplication,
    OfficialBusinessFormData,
    OfficialBusinessFormValues,
} from '@features/Applications/components/OfficialBusiness/types';

import ModalTitle from '@shared/components/common/ModalTitle';
import { PaginatedTable } from '@shared/components/common/PaginatedTable';
import TableRefreshControl from '@shared/components/common/TableRefreshControl';
import { useBreakpoint } from '@shared/hooks/useBreakpoint';
import type { ModalMode } from '@shared/types';

const resource = createTableResource('Application');

const initialValues: OfficialBusinessFormValues = {
    appIdEnc: '0',
    obType: '',
    inoutDate: null,
    inoutTime: '00:00',
    inoutLocation: '',
    inoutLocationOthers: '',
    daysFrom: null,
    daysTo: null,
    reason: '',
    verify: false,
};

const toDateValue = (value?: string | null): string | null => (value ? value.slice(0, 10) : null);
const toTimeValue = (value?: string | null): string => (value ? value.slice(0, 5) : '00:00');

const PendingOBApplicationTable = () => {
    const pending = useOfficialBusinessStore((s) => s.pending);
    const pendingFetched = useOfficialBusinessStore((s) => s.pending.fetched);
    const pendingUpdatedAt = useOfficialBusinessStore((s) => s.pendingUpdatedAt);
    const formData = useOfficialBusinessStore((s) => s.formData);
    const fetchPending = useOfficialBusinessStore((s) => s.fetchPending);
    const fetchForm = useOfficialBusinessStore((s) => s.fetchForm);
    const cancelApplication = useOfficialBusinessStore((s) => s.cancelApplication);
    const updating = useOfficialBusinessStore((s) => s.updating);

    const [mode, setMode] = useState<ModalMode>(null);
    const [search, setSearch] = useState('');
    const [toDelete, setToDelete] = useState<OfficialBusinessApplication | null>(null);
    const [openingAdd, setOpeningAdd] = useState(false);
    const [editingId, setEditingId] = useState<string | null>(null);

    const form = useForm<OfficialBusinessFormValues>({
        initialValues,
        validate: {
            obType: (value) => (value ? null : 'OB type is required'),
            inoutDate: (value, values) =>
                (values.obType === 'In' || values.obType === 'Out') && !value ? 'Date is required' : null,
            inoutTime: (value, values) =>
                (values.obType === 'In' || values.obType === 'Out') && !value ? 'Time is required' : null,
            inoutLocation: (value, values) =>
                (values.obType === 'In' || values.obType === 'Out') && !value ? 'Location is required' : null,
            daysFrom: (value, values) => (values.obType === 'Days' && !value ? 'Date from is required' : null),
            daysTo: (value, values) => (values.obType === 'Days' && !value ? 'Date to is required' : null),
            reason: (value) => (value?.trim() ? null : 'Reason is required'),
        },
    });

    const [deletePrompt, { open: openDelete, close: closeDelete }] = useDisclosure(false);
    const [showModalForm, { open: openModalForm, close: closeModalForm }] = useDisclosure(false);

    useEffect(() => {
        if (pendingFetched) return;
        fetchPending().catch(() => toast.error('Failed to load official business applications.'));
    }, [pendingFetched, fetchPending]);

    const filteredData = useMemo(() => {
        if (!search) return pending.data;

        const term = search.toLowerCase();
        return pending.data.filter((row) =>
            [row.obAppNo, row.obAppDate, row.obType, row.obDateFrom, row.obDateTo, row.r_status]
                .some((val) => String(val ?? '').toLowerCase().includes(term))
        );
    }, [search, pending.data]);

    const setFormValues = (data: OfficialBusinessFormData, encId: string) => {
        const selected = data.selected_row?.rows?.[0];
        const locationCodes = (data.locations?.rows ?? []).map((row) => row.locationCode);
        const firstType = data.in_out?.rows?.find((row) => row.val)?.val ?? '';
        const firstLocation = locationCodes.find((code) => code) ?? '';

        // Blade: known location code stays selected; an unknown non-empty
        // location becomes "Others" with the free text kept.
        let inoutLocation = firstLocation;
        let inoutLocationOthers = '';
        if (selected?.obLocation) {
            if (locationCodes.includes(selected.obLocation)) {
                inoutLocation = selected.obLocation;
            } else {
                inoutLocation = 'Others';
                inoutLocationOthers = selected.obLocation;
            }
        }

        form.setValues({
            appIdEnc: encId,
            obType: selected?.obType ?? firstType,
            inoutDate: toDateValue(selected?.obDateFrom),
            // Blade quirk: the single time field is seeded from obTimeTo.
            inoutTime: toTimeValue(selected?.obTimeTo),
            inoutLocation,
            inoutLocationOthers,
            daysFrom: toDateValue(selected?.obDateFrom),
            daysTo: toDateValue(selected?.obDateTo),
            reason: selected?.obReason ?? '',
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
            toast.error('Failed to load the official business form.');
        } finally {
            setOpeningAdd(false);
        }
    };

    const handleEdit = async (row: OfficialBusinessApplication) => {
        if (!row.enc_id) return;

        setEditingId(row.enc_id);
        try {
            const data = await fetchForm(row.enc_id);
            setFormValues(data, row.enc_id);
            setMode('edit');
            openModalForm();
        } catch {
            toast.error('Failed to load the official business form.');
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
        { key: 'obAppNo', label: 'App #' },
        { key: 'obAppDate', label: 'App Date' },
        { key: 'obType', label: 'Official Business Type' },
        {
            key: 'obDateFrom',
            label: 'Official Business Date',
            render: (row: OfficialBusinessApplication) => `${row.obDateFrom ?? ''} to ${row.obDateTo ?? ''}`,
        },
        { key: 'r_status', label: 'Status' },
        {
            key: 'actions',
            label: 'Actions',
            render: (row: OfficialBusinessApplication) => (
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
                            fetchPending().catch(() => toast.error('Failed to load official business applications.'))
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
                    Are you sure you want to cancel application #<b>{toDelete?.obAppNo}</b>? This action cannot be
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
                title={<ModalTitle mode={mode} title={`Official Business ${resource.name}`} />}
                opened={showModalForm}
                onClose={closeModalForm}
                withCloseButton={false}
                size={800}
                centered
            >
                <OBApplicationForm mode={mode} onClose={closeModalForm} form={form} formData={formData} />
            </Modal>
        </>
    );
};

export default PendingOBApplicationTable;
