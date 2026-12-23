import api from '@app/apiClient';
import { useEffect, useMemo, useState } from 'react';

import { Button, Divider, Group, Loader, Modal, Stack, Text, TextInput } from '@mantine/core';
import { IconArrowRight, IconSearch } from '@tabler/icons-react';
import toast from 'react-hot-toast';

import { createTableResource } from '@common/helpers';

import ApplicationFilter from '@features/Applications/components/ApplicationFilter';
import {
    certificateTypeLabel,
    toBool,
    visaForWhoseLabel,
    visaKindLabel,
} from '@features/Applications/components/HRDCertificate/helpers';
import { useHrdCertificateStore } from '@features/Applications/components/HRDCertificate/store';
import type { HrdCertificateApplication } from '@features/Applications/components/HRDCertificate/types';

import { ApprovalWizard } from '@shared/components/common/ApprovalWizard';
import ModalTitle from '@shared/components/common/ModalTitle';
import { PaginatedTable } from '@shared/components/common/PaginatedTable';
import TableRefreshControl from '@shared/components/common/TableRefreshControl';
import { useBreakpoint } from '@shared/hooks/useBreakpoint';

const resource = createTableResource('Application');

const purposeSummary = (row: HrdCertificateApplication): string[] => {
    const lines: string[] = [];

    if (toBool(row.creditCardApp)) {
        lines.push(`Credit card application${row.creditCardAppBank ? ` — ${row.creditCardAppBank}` : ''}`);
    }

    if (toBool(row.visaApp)) {
        const whose = visaForWhoseLabel(row.visaAppForWhose);
        const whoseDetail =
            row.visaAppForWhose === 'fwaOthers' && row.visaAppForWhoseOtherDetail
                ? ` (${row.visaAppForWhoseOtherDetail})`
                : '';
        const kind = visaKindLabel(row.visaAppKind);
        const kindDetail =
            row.visaAppKind === 'kovOthers' && row.visaAppKindOtherDetail ? ` (${row.visaAppKindOtherDetail})` : '';
        const parts = [
            row.visaAppCtry ? `Country: ${row.visaAppCtry}` : '',
            whose ? `For: ${whose}${whoseDetail}` : '',
            kind ? `Kind: ${kind}${kindDetail}` : '',
        ].filter(Boolean);

        lines.push(`Visa application${parts.length ? ` — ${parts.join(', ')}` : ''}`);
    }

    if (toBool(row.loanApp)) {
        lines.push(`Loan application${row.loanAppInstitution ? ` — ${row.loanAppInstitution}` : ''}`);
    }

    if (toBool(row.idApp)) {
        const parts = [row.idAppHospital, row.idAppHospRecipient].filter(Boolean);
        lines.push(`ID application with hospital/outlet${parts.length ? ` — ${parts.join(', ')}` : ''}`);
    }

    if (toBool(row.otherPurpose)) {
        lines.push(`Other purpose${row.otherPurposeDetail ? ` — ${row.otherPurposeDetail}` : ''}`);
    }

    return lines;
};

const HRDCertApplicationHistoryTable = () => {
    const history = useHrdCertificateStore((s) => s.history);
    const historyFetched = useHrdCertificateStore((s) => s.history.fetched);
    const historyUpdatedAt = useHrdCertificateStore((s) => s.historyUpdatedAt);
    const statusOptions = useHrdCertificateStore((s) => s.statusOptions);
    const formData = useHrdCertificateStore((s) => s.formData);
    const fetchHistory = useHrdCertificateStore((s) => s.fetchHistory);
    const fetchStatusOptions = useHrdCertificateStore((s) => s.fetchStatusOptions);
    const fetchForm = useHrdCertificateStore((s) => s.fetchForm);

    const [search, setSearch] = useState('');
    const [filters, setFilters] = useState<{
        dateFrom: string | null;
        dateTo: string | null;
        status: string | null;
    }>({ dateFrom: null, dateTo: null, status: null });
    const [toView, setToView] = useState<HrdCertificateApplication | null>(null);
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
            .catch(() => toast.error('Failed to load HRD certificate history.'));
    }, [historyFetched, fetchHistory, fetchStatusOptions]);

    const filteredData = useMemo(() => {
        if (!search) return history.data;

        const term = search.toLowerCase();
        return history.data.filter((row) =>
            [row.appNo, row.requestDate, row.fullName, row.name, row.costName, row.departmentName, row.dateNeeded, row.r_status].some(
                (val) => String(val ?? '').toLowerCase().includes(term)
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
            toast.error('Failed to load HRD certificate history.');
        }
    };

    const handleView = async (row: HrdCertificateApplication) => {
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
    const downloadCertificate = async () => {
        try {
            const { data } = await api.get<Blob>('/api/applications/hrd-certificate/attachment', {
                params: { number: details?.appNo },
                responseType: 'blob',
            });
            const url = URL.createObjectURL(data);
            const anchor = document.createElement('a');
            anchor.href = url;
            anchor.download = 'HRD-certificate.pdf';
            anchor.click();
            window.setTimeout(() => URL.revokeObjectURL(url), 1000);
        } catch {
            toast.error('The certificate PDF is unavailable.');
        }
    };
    const purposes = details ? purposeSummary(details) : [];

    const columns = [
        { key: 'appNo', label: 'App #' },
        { key: 'requestDate', label: 'App Date' },
        {
            key: 'fullName',
            label: 'Employee Name',
            render: (row: HrdCertificateApplication) => row.fullName ?? row.name ?? '',
        },
        {
            key: 'costName',
            label: 'Center',
            render: (row: HrdCertificateApplication) => row.costName ?? row.costCenter ?? '',
        },
        {
            key: 'departmentName',
            label: 'Department',
            render: (row: HrdCertificateApplication) => row.departmentName ?? row.department ?? '',
        },
        { key: 'dateNeeded', label: 'Date Needed' },
        { key: 'r_status', label: 'Status' },
        {
            key: 'actions',
            label: 'Actions',
            render: (row: HrdCertificateApplication) => (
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
                title={<ModalTitle title="HRD Certificate Application Details" />}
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
                    <Stack gap="sm">
                        <Group grow>
                            <TextInput label="Application Number" readOnly value={details?.appNo ?? ''} />
                            <TextInput label="Application Date" readOnly value={details?.requestDate ?? ''} />
                            <TextInput label="Date Needed" readOnly value={details?.dateNeeded ?? ''} />
                        </Group>
                        <Group grow>
                            <TextInput label="Employee ID" readOnly value={details?.identityID ?? ''} />
                            <TextInput
                                label="Employee Name"
                                readOnly
                                value={details?.name ?? details?.fullName ?? ''}
                            />
                            <TextInput label="Status" readOnly value={details?.r_status ?? ''} />
                        </Group>
                        <Group grow>
                            <TextInput
                                label="Cost Center"
                                readOnly
                                value={details?.costCenter ?? details?.costName ?? ''}
                            />
                            <TextInput
                                label="Department"
                                readOnly
                                value={details?.department ?? details?.departmentName ?? ''}
                            />
                        </Group>

                        <Divider my="xs" />

                        <TextInput
                            label="Certificate Requested"
                            readOnly
                            value={certificateTypeLabel(details?.certOfemp)}
                        />
                        {details?.certOfemp === 'OtherCertificate' && details?.otherCertDetail && (
                            <TextInput label="Certificate Details" readOnly value={details.otherCertDetail} />
                        )}

                        <Divider my="xs" />

                        <Text size="sm" fw={600}>
                            Purpose of Request
                        </Text>
                        {purposes.length ? (
                            purposes.map((line) => (
                                <Text key={line} size="sm" c="dimmed">
                                    {line}
                                </Text>
                            ))
                        ) : (
                            <Text size="sm" c="dimmed">
                                No purpose indicated.
                            </Text>
                        )}
                    </Stack>
                )}
                {formData?.hasCertificatePdf && <Button mt="md" onClick={downloadCertificate}>Download certificate PDF</Button>}
                <ApprovalWizard steps={formData?.wizard?.rows} />
            </Modal>
        </>
    );
};

export default HRDCertApplicationHistoryTable;
