import { useEffect, useState } from 'react';

import { Alert, Button, Card, Divider, Group, Loader, Modal, Stack, Text, Textarea, TextInput } from '@mantine/core';
import { IconCircleCheckFilled, IconCircleXFilled, IconInfoCircle } from '@tabler/icons-react';
import toast from 'react-hot-toast';

import { parseSPErrorMessage } from '@features/ForApproval/components/OfficialBusiness/services';
import { useOfficialBusinessApprovalStore } from '@features/ForApproval/components/OfficialBusiness/store';

import { ApprovalWizard } from '@shared/components/common/ApprovalWizard';
import ModalTitle from '@shared/components/common/ModalTitle';
import { useBreakpoint } from '@shared/hooks/useBreakpoint';

type OfficialBusinessApprovalDetailsModalProps = {
    opened: boolean;
    encId: string | null;
    allowAction?: boolean;
    locked?: boolean;
    onClose: () => void;
    onActionComplete?: () => void;
};

const OfficialBusinessApprovalDetailsModal = ({
    opened,
    encId,
    allowAction = false,
    locked = false,
    onClose,
    onActionComplete,
}: OfficialBusinessApprovalDetailsModalProps) => {
    const isWide = useBreakpoint(625);

    const details = useOfficialBusinessApprovalStore((s) => s.details);
    const fetchingDetails = useOfficialBusinessApprovalStore((s) => s.fetchingDetails);
    const fetchDetails = useOfficialBusinessApprovalStore((s) => s.fetchDetails);
    const respond = useOfficialBusinessApprovalStore((s) => s.respond);
    const updating = useOfficialBusinessApprovalStore((s) => s.updating);

    const [remarks, setRemarks] = useState('');
    const [action, setAction] = useState<'0' | '1' | null>(null);
    const [confirmOpen, setConfirmOpen] = useState(false);

    useEffect(() => {
        if (!opened || !encId) return;

        setRemarks('');
        setAction(null);
        setConfirmOpen(false);
        fetchDetails(encId).catch(() => toast.error('Failed to load application details.'));
    }, [opened, encId, fetchDetails]);

    const row = details?.details?.rows?.[0] ?? null;
    const isLocked = Number(row?.approverLocked ?? (locked ? 1 : 0)) === 1;

    const handleAskAction = async (val: '0' | '1') => {
        if (!encId || updating) return;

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
            const result = await respond({ id: encId, val: action, pint_mode: 1, remarks });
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
                title={<ModalTitle title="Official Business Application Details" />}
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
                        <Group grow={isWide}>
                            <TextInput label="Application Number" readOnly value={row.obAppNo ?? ''} />
                            <TextInput label="Application Date" readOnly value={row.obAppDate ?? ''} />
                            <TextInput label="Cost Center" readOnly value={row.obCosCenter ?? row.costName ?? ''} />
                        </Group>

                        <Group grow={isWide}>
                            <TextInput label="Employee ID" readOnly value={row.obID ?? ''} />
                            <TextInput label="Employee Name" readOnly value={row.obName ?? ''} />
                            <TextInput
                                label="Department"
                                readOnly
                                value={row.departmentName ?? row.department ?? ''}
                            />
                        </Group>

                        <Group grow={isWide}>
                            <TextInput label="Date From" readOnly value={row.obDateFrom ?? row.obDate ?? ''} />
                            <TextInput label="Date To" readOnly value={row.obDateTo ?? ''} />
                            <TextInput label="Type" readOnly value={row.obType ?? ''} />
                        </Group>

                        <Group grow={isWide}>
                            <TextInput label="Location" readOnly value={row.locationName ?? row.obLocation ?? ''} />
                        </Group>

                        <Textarea label="Reason" readOnly autosize minRows={2} value={row.obReason ?? ''} />

                        {(details?.officialbusinesslist?.rows?.length ?? 0) > 0 && (
                            <div className="space-y-2">
                                <Divider />
                                <Text fw={600} size="sm">
                                    Official Business Days
                                </Text>
                                <Stack gap="xs">
                                    {(details?.officialbusinesslist?.rows ?? []).map((day, index) => (
                                        <Card key={`${day.obLstID ?? index}-${index}`} withBorder padding="sm">
                                            <Text size="sm">
                                                {day.obLstDate ?? '—'} · {day.locationName ?? day.obLocation ?? '—'} ·{' '}
                                                {day.obLstTimeFrom ?? ''} -- {day.obLstTimeTo ?? ''} ·{' '}
                                                {day.obLstTotHours ?? ''}h
                                            </Text>
                                        </Card>
                                    ))}
                                </Stack>
                            </div>
                        )}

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

                                <ApprovalWizard steps={details?.wizard?.rows} />
                            </>
                        )}

                        {allowAction && (
                            <>
                                <Divider />
                                {isLocked ? (
                                    <Alert color="red" variant="light" icon={<IconInfoCircle />}>
                                        Buttons are disabled due to payroll locked
                                    </Alert>
                                ) : (
                                    <>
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
                    <b>{row?.obAppNo}</b>?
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

export default OfficialBusinessApprovalDetailsModal;
