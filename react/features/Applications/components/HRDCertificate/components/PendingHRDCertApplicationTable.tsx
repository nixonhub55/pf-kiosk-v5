import { useEffect, useMemo, useState } from 'react';

import { ActionIcon, Alert, Button, Group, Modal, TextInput } from '@mantine/core';
import { useForm } from '@mantine/form';
import { useDisclosure } from '@mantine/hooks';
import { IconCheckFilled, IconEdit, IconInfoCircle, IconPlus, IconSearch, IconTrash, IconX } from '@tabler/icons-react';
import toast from 'react-hot-toast';

import { createTableResource } from '@common/helpers';

import HrdCertificateApplicationForm from '@features/Applications/components/HRDCertificate/components/HRDCertificateApplicationForm';
import { applicationToFormValues } from '@features/Applications/components/HRDCertificate/helpers';
import { parseSPErrorMessage } from '@features/Applications/components/HRDCertificate/services';
import { useHrdCertificateStore } from '@features/Applications/components/HRDCertificate/store';
import type {
    HrdCertificateApplication,
    HrdCertificateFormData,
    HrdCertificateFormValues,
} from '@features/Applications/components/HRDCertificate/types';

import ModalTitle from '@shared/components/common/ModalTitle';
import { PaginatedTable } from '@shared/components/common/PaginatedTable';
import TableRefreshControl from '@shared/components/common/TableRefreshControl';
import { useBreakpoint } from '@shared/hooks/useBreakpoint';
import type { ModalMode } from '@shared/types';

const resource = createTableResource('Application');

const initialValues: HrdCertificateFormValues = {
    appIdEnc: '0',
    dateNeeded: null,
    certType: '',
    certOtherDetail: '',
    creditCard: false,
    creditCardBank: '',
    visa: false,
    visaCountry: '',
    visaForWhose: '',
    visaForWhoseOther: '',
    visaKind: '',
    visaKindOther: '',
    loan: false,
    loanInstitution: '',
    idApplication: false,
    idHospital: '',
    idRecipient: '',
    otherPurpose: false,
    otherPurposeDetail: '',
};

const PendingHRDCertApplicationTable = () => {
    const pending = useHrdCertificateStore((s) => s.pending);
    const pendingFetched = useHrdCertificateStore((s) => s.pending.fetched);
    const pendingUpdatedAt = useHrdCertificateStore((s) => s.pendingUpdatedAt);
    const formData = useHrdCertificateStore((s) => s.formData);
    const fetchPending = useHrdCertificateStore((s) => s.fetchPending);
    const fetchForm = useHrdCertificateStore((s) => s.fetchForm);
    const cancelApplication = useHrdCertificateStore((s) => s.cancelApplication);
    const updating = useHrdCertificateStore((s) => s.updating);

    const [mode, setMode] = useState<ModalMode>(null);
    const [search, setSearch] = useState('');
    const [toDelete, setToDelete] = useState<HrdCertificateApplication | null>(null);
    const [openingAdd, setOpeningAdd] = useState(false);
    const [editingId, setEditingId] = useState<string | null>(null);

    const form = useForm<HrdCertificateFormValues>({
        initialValues,
        validate: {
            dateNeeded: (value) => (value ? null : 'Date needed is required'),
            certType: (value) => (value ? null : 'Please select the certificate you need'),
            certOtherDetail: (value, values) =>
                values.certType === 'checkOC' && !value?.trim() ? 'Please specify the certificate' : null,
            creditCardBank: (value, values) =>
                values.creditCard && !value?.trim() ? 'Bank or credit card company is required' : null,
            visaCountry: (value, values) =>
                values.visa && !value?.trim() ? 'Country is required' : null,
            visaForWhose: (value, values) => (values.visa && !value ? 'Select for whose application' : null),
            visaForWhoseOther: (value, values) =>
                values.visa && values.visaForWhose === 'checkSPE' && !value?.trim() ? 'Please specify' : null,
            visaKind: (value, values) => (values.visa && !value ? 'Select the kind of visa' : null),
            visaKindOther: (value, values) =>
                values.visa && values.visaKind === 'checkSPE2' && !value?.trim() ? 'Please specify' : null,
            loanInstitution: (value, values) =>
                values.loan && !value?.trim() ? 'Financing institution is required' : null,
            idHospital: (value, values) =>
                values.idApplication && !value?.trim() ? 'Hospital name is required' : null,
            idRecipient: (value, values) =>
                values.idApplication && !value?.trim() ? 'Recipient is required' : null,
            otherPurposeDetail: (value, values) =>
                values.otherPurpose && !value?.trim() ? 'Please specify the purpose' : null,
        },
    });

    const [deletePrompt, { open: openDelete, close: closeDelete }] = useDisclosure(false);
    const [showModalForm, { open: openModalForm, close: closeModalForm }] = useDisclosure(false);

    useEffect(() => {
        if (pendingFetched) return;
        fetchPending().catch(() => toast.error('Failed to load HRD certificate applications.'));
    }, [pendingFetched, fetchPending]);

    const filteredData = useMemo(() => {
        if (!search) return pending.data;

        const term = search.toLowerCase();
        return pending.data.filter((row) =>
            [row.appNo, row.requestDate, row.name, row.fullName, row.costCenter, row.department, row.dateNeeded, row.r_status].some(
                (val) => String(val ?? '').toLowerCase().includes(term)
            )
        );
    }, [search, pending.data]);

    const setFormValues = (data: HrdCertificateFormData, encId: string) => {
        form.setValues(applicationToFormValues(data.app_details?.rows?.[0], encId));
    };

    const handleAdd = async () => {
        setOpeningAdd(true);
        try {
            const data = await fetchForm('0');
            setFormValues(data, '0');
            setMode('add');
            openModalForm();
        } catch {
            toast.error('Failed to load the HRD certificate form.');
        } finally {
            setOpeningAdd(false);
        }
    };

    const handleEdit = async (row: HrdCertificateApplication) => {
        if (!row.enc_id) return;

        setEditingId(row.enc_id);
        try {
            const data = await fetchForm(row.enc_id);
            setFormValues(data, row.enc_id);
            setMode('edit');
            openModalForm();
        } catch {
            toast.error('Failed to load the HRD certificate form.');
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
        { key: 'appNo', label: 'App #' },
        { key: 'requestDate', label: 'App Date' },
        {
            key: 'name',
            label: 'Employee Name',
            render: (row: HrdCertificateApplication) => row.name ?? row.fullName ?? '',
        },
        { key: 'costCenter', label: 'Center' },
        { key: 'department', label: 'Department' },
        { key: 'dateNeeded', label: 'Date Needed' },
        { key: 'r_status', label: 'Status' },
        {
            key: 'actions',
            label: 'Actions',
            render: (row: HrdCertificateApplication) => (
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
                            fetchPending().catch(() => toast.error('Failed to load HRD certificate applications.'))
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
                    Are you sure you want to cancel application #<b>{toDelete?.appNo}</b>? This action cannot be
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
                title={<ModalTitle mode={mode} title={`HRD Certificate ${resource.name}`} />}
                opened={showModalForm}
                onClose={closeModalForm}
                withCloseButton={false}
                size={800}
                centered
            >
                <HrdCertificateApplicationForm mode={mode} onClose={closeModalForm} form={form} formData={formData} />
            </Modal>
        </>
    );
};

export default PendingHRDCertApplicationTable;
