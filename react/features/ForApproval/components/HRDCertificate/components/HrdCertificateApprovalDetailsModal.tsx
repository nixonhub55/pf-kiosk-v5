import { useEffect, useRef, useState } from 'react';

import { Alert, Button, Divider, FileInput, Group, Loader, Modal, Text, Textarea } from '@mantine/core';
import { useForm } from '@mantine/form';
import { IconCircleCheckFilled, IconCircleXFilled, IconInfoCircle } from '@tabler/icons-react';
import toast from 'react-hot-toast';

import HrdCertificateApplicationForm from '@features/Applications/components/HRDCertificate/components/HRDCertificateApplicationForm';
import { applicationToFormValues } from '@features/Applications/components/HRDCertificate/helpers';
import type { HrdCertificateFormData } from '@features/Applications/components/HRDCertificate/types';
import { parseSPErrorMessage } from '@features/ForApproval/components/HRDCertificate/services';
import { useHrdCertificateApprovalStore } from '@features/ForApproval/components/HRDCertificate/store';

import ModalTitle from '@shared/components/common/ModalTitle';

type HrdCertificateApprovalDetailsModalProps = {
    opened: boolean;
    encId: string | null;
    allowAction?: boolean;
    locked?: boolean;
    onClose: () => void;
    onActionComplete?: () => void;
};

const HrdCertificateApprovalDetailsModal = ({
    opened,
    encId,
    allowAction = false,
    locked = false,
    onClose,
    onActionComplete,
}: HrdCertificateApprovalDetailsModalProps) => {
    const details = useHrdCertificateApprovalStore((s) => s.details);
    const fetchingDetails = useHrdCertificateApprovalStore((s) => s.fetchingDetails);
    const fetchDetails = useHrdCertificateApprovalStore((s) => s.fetchDetails);
    const respond = useHrdCertificateApprovalStore((s) => s.respond);
    const updating = useHrdCertificateApprovalStore((s) => s.updating);

    const [certificate, setCertificate] = useState<File | null>(null);
    const [remarks, setRemarks] = useState('');
    const [action, setAction] = useState<'0' | '1' | null>(null);
    const [confirmOpen, setConfirmOpen] = useState(false);
    const form = useForm({ initialValues: applicationToFormValues(undefined, encId ?? '') });
    const formRef = useRef(form);
    formRef.current = form;

    useEffect(() => {
        if (!opened || !encId) return;

        setCertificate(null);
        setRemarks('');
        setAction(null);
        setConfirmOpen(false);
        formRef.current.reset();
        fetchDetails(encId).catch(() => toast.error('Failed to load application details.'));
    }, [opened, encId, fetchDetails]);

    const row = details?.details?.rows?.[0] ?? null;
    const isLocked = Number(row?.approverLocked ?? (locked ? 1 : 0)) === 1;

    useEffect(() => {
        if (row && encId) formRef.current.setValues(applicationToFormValues(row, encId));
    }, [row, encId]);

    const applicationFormData: HrdCertificateFormData | null = details && row ? {
        id: row.appNo,
        app_details: details.details as unknown as HrdCertificateFormData['app_details'],
        user_details: { rows: [], num: 0, msg: '' },
        wizard: details.wizard,
    } : null;

    const handleAskAction = async (val: '0' | '1') => {
        if (!encId || updating) return;

        if (val === '1' && !details?.hasPdf && (!details?.canAttachPdf || !certificate)) {
            toast.error(details?.canAttachPdf
                ? 'Attach the certificate PDF before approving.'
                : 'Private certificate storage is unavailable. Approval is disabled until storage is configured.');
            return;
        }
        if (val === '0' && !remarks.trim()) {
            toast.error('You cannot reject a request without rejection remarks.');
            return;
        }

        try {
            // Blade validates first (pint_mode 0), then confirms before committing.
            const result = await respond({ id: encId, val, pint_mode: 0, remarks });
            if (Number(result.num) !== 0) {
                toast.error(parseSPErrorMessage(result));
                return;
            }

            setAction(val);
            setConfirmOpen(true);
        } catch {
            toast.error('Failed to validate the response. Please try again.');
        }
    };

    const handleConfirm = async () => {
        if (!encId || !action || updating) return;

        try {
            const result = await respond({ id: encId, val: action, pint_mode: 1, remarks,
                certificate: action === '1' ? certificate ?? undefined : undefined });
            if (Number(result.num) !== 0) {
                toast.error(parseSPErrorMessage(result));
                setConfirmOpen(false);
                return;
            }

            toast.success(action === '1' ? 'Application approved successfully.' : 'Application rejected successfully.');
            setConfirmOpen(false);
            setAction(null);
            onActionComplete?.();
            onClose();
        } catch {
            toast.error('Failed to submit the response. Please try again.');
        }
    };

    return (
        <>
            <Modal
                title={<ModalTitle title="HRD Certificate Application Details" />}
                opened={opened}
                onClose={onClose}
                size={800}
                centered
            >
                {fetchingDetails && !row ? (
                    <Group justify="center" py="xl">
                        <Loader size="sm" />
                    </Group>
                ) : !row ? (
                    <Text size="sm" c="dimmed" ta="center" py="xl">
                        No details found for this application.
                    </Text>
                ) : (
                    <div className="space-y-3">
                        <HrdCertificateApplicationForm
                            mode="edit"
                            onClose={() => undefined}
                            form={form}
                            formData={applicationFormData}
                            readOnly
                        />

                        {!allowAction && (
                            <>
                                <Group grow={isWide}>
                                    <TextInput label="Last Checked By" readOnly value={row.r_approverName ?? ''} />
                                    <TextInput label="Checked Date" readOnly value={row.r_approvedDate ?? ''} />
                                </Group>

                                {row.r_decision === 'D' && (
                                    <Alert color="red" variant="light" title="Checker Remarks">
                                        {row.r_remarks || '—'}
                                    </Alert>
                                )}

                            </>
                        )}

                        {allowAction && (
                            <>
                                <Divider />
                                <Text fw={700} size="lg">Approval</Text>
                                {isLocked ? (
                                    <Alert color="red" variant="light" icon={<IconInfoCircle />}>
                                        Buttons are disabled due to payroll locked
                                    </Alert>
                                ) : (
                                    <>
                                        {details?.canAttachPdf && (
                                            <FileInput
                                                label={details.hasPdf
                                                    ? 'Replace attached certificate PDF (optional)'
                                                    : 'Certificate PDF (required to approve)'}
                                                withAsterisk={!details.hasPdf}
                                                accept="application/pdf" value={certificate}
                                                onChange={setCertificate} clearable />
                                        )}
                                        {!details?.canAttachPdf && !details?.hasPdf && (
                                            <Alert color="red" variant="light" icon={<IconInfoCircle />}>
                                                Private certificate storage is unavailable. Approval is disabled until storage is configured.
                                            </Alert>
                                        )}
                                        {details?.hasPdf && <Text size="sm">
                                            {certificate
                                                ? 'The selected PDF will replace the attached certificate and be included in the approval email.'
                                                : 'A certificate PDF is already attached and will be included in the approval email.'}
                                        </Text>}
                                        <Textarea
                                            label="Rejection Remarks"
                                            placeholder="Required when rejecting the request"
                                            maxLength={200}
                                            autosize
                                            minRows={2}
                                            value={remarks}
                                            onChange={(event) => setRemarks(event.currentTarget.value)}
                                        />

                                        <Group justify="flex-end" mt="md">
                                            <Button
                                                color="red"
                                                variant="light"
                                                loading={updating}
                                                onClick={() => handleAskAction('0')}
                                                leftSection={<IconCircleXFilled size={16} />}
                                            >
                                                Reject
                                            </Button>
                                            <Button
                                                color="green"
                                                loading={updating}
                                                disabled={!details?.hasPdf && (!details?.canAttachPdf || !certificate)}
                                                onClick={() => handleAskAction('1')}
                                                leftSection={<IconCircleCheckFilled size={16} />}
                                            >
                                                Approve
                                            </Button>
                                        </Group>
                                    </>
                                )}
                            </>
                        )}
                    </div>
                )}
            </Modal>

            <Modal
                title={<ModalTitle title={`${action === '1' ? 'Approve' : 'Reject'} Application`} />}
                opened={confirmOpen}
                onClose={() => {
                    if (updating) return;
                    setConfirmOpen(false);
                }}
                withCloseButton={false}
                centered
            >
                <Text size="sm">
                    Are you sure you want to {action === '1' ? 'approve' : 'reject'} application #
                    <b>{row?.appNo}</b>?
                </Text>
                <Group className="mt-5" grow>
                    <Button variant="default" disabled={updating} onClick={() => setConfirmOpen(false)}>
                        Cancel
                    </Button>
                    <Button
                        color={action === '1' ? 'green' : 'red'}
                        loading={updating}
                        onClick={handleConfirm}
                        leftSection={
                            action === '1' ? <IconCircleCheckFilled size={16} /> : <IconCircleXFilled size={16} />
                        }
                    >
                        Yes, {action === '1' ? 'Approve' : 'Reject'}
                    </Button>
                </Group>
            </Modal>
        </>
    );
};

export default HrdCertificateApprovalDetailsModal;
