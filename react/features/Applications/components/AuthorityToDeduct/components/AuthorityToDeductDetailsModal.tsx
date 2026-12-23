import { useEffect, useState } from 'react';

import { Alert, Button, Checkbox, Divider, Group, Loader, Modal, Stack, Table, Text, TextInput } from '@mantine/core';
import { IconCheckFilled, IconInfoCircle, IconX } from '@tabler/icons-react';
import toast from 'react-hot-toast';

import { employeeName, formatDate, formatPeso, isUnacknowledged } from '@features/Applications/components/AuthorityToDeduct/helpers';
import { useAuthorityToDeductStore } from '@features/Applications/components/AuthorityToDeduct/store';

import ModalTitle from '@shared/components/common/ModalTitle';

type AuthorityToDeductDetailsModalProps = {
    opened: boolean;
    formNo: string | null;
    /** Pending forms can be acknowledged or declined; history forms are read-only. */
    allowAction?: boolean;
    onClose: () => void;
};

const AuthorityToDeductDetailsModal = ({
    opened,
    formNo,
    allowAction = false,
    onClose,
}: AuthorityToDeductDetailsModalProps) => {
    const details = useAuthorityToDeductStore((s) => s.details);
    const companyName = useAuthorityToDeductStore((s) => s.companyName);
    const fetchingDetails = useAuthorityToDeductStore((s) => s.fetchingDetails);
    const updating = useAuthorityToDeductStore((s) => s.updating);
    const fetchDetails = useAuthorityToDeductStore((s) => s.fetchDetails);
    const acknowledgeApplication = useAuthorityToDeductStore((s) => s.acknowledgeApplication);
    const declineApplication = useAuthorityToDeductStore((s) => s.declineApplication);

    const [acknowledged, setAcknowledged] = useState(false);
    const [confirmAction, setConfirmAction] = useState<'acknowledge' | 'decline' | null>(null);

    useEffect(() => {
        if (!opened || !formNo) return;

        setAcknowledged(false);
        setConfirmAction(null);
        fetchDetails(formNo).catch(() => toast.error('Failed to load Authority to Deduct details.'));
    }, [opened, formNo, fetchDetails]);

    const handleRequestAction = (action: 'acknowledge' | 'decline') => {
        // Blade blocks confirmation until "I Acknowledged" is ticked.
        if (action === 'acknowledge' && !acknowledged) {
            toast.error('Please Acknowledge the form');
            return;
        }

        setConfirmAction(action);
    };

    const handleConfirmAction = async () => {
        if (!details || !confirmAction) return;

        try {
            const result =
                confirmAction === 'acknowledge'
                    ? await acknowledgeApplication({ formNo: details.formNo, appNo: details.appNo })
                    : await declineApplication(details.formNo);

            if (result.num !== 0) {
                toast.error(result.msg || 'Something went wrong. Please try again.');
                return;
            }

            toast.success(
                confirmAction === 'acknowledge'
                    ? 'ATD Form successfully Acknowledged'
                    : 'ATD Form successfully declined'
            );
            setConfirmAction(null);
            onClose();
        } catch {
            toast.error('Something went wrong. Please try again.');
        }
    };

    const canAct = allowAction && isUnacknowledged(details);

    const deductionRows: { label: string; value: React.ReactNode }[] = details
        ? [
              { label: 'Purpose for Deduction', value: details.purpose ?? '' },
              { label: 'Department', value: details.departmentName ?? '' },
              {
                  label: 'Total Amount',
                  value: `${formatPeso(details.totalAmount)}${
                      details.contractType ? ` (${details.contractType})` : ''
                  }`,
              },
              { label: 'Amount to be deducted per month', value: formatPeso(details.amountDeductedPerMonth) },
              { label: 'Amount to be deducted per payroll', value: formatPeso(details.amountDeductedPerPayroll) },
              { label: 'Start Date of Deduction', value: formatDate(details.effectiveDate) },
              { label: 'Last Date of Deduction', value: formatDate(details.lastDateofDeduction) },
              { label: 'Important Agreement/Instruction', value: details.agreement ?? '' },
          ]
        : [];

    return (
        <>
            <Modal
                title={<ModalTitle title="Authority to Deduct Details" />}
                opened={opened}
                onClose={onClose}
                size={760}
                centered
            >
                {fetchingDetails ? (
                    <Group justify="center" py="xl">
                        <Loader size="sm" />
                    </Group>
                ) : !details ? (
                    <Text size="sm" c="dimmed" ta="center" py="xl">
                        No details found for this application.
                    </Text>
                ) : (
                    <Stack gap="sm">
                        <Group grow>
                            <TextInput label="Form Number" readOnly value={details.formNo ?? ''} />
                            <TextInput label="Version No." readOnly value={details.versionNo ?? ''} />
                        </Group>

                        <Group grow>
                            <TextInput label="ID #" readOnly value={details.identityId ?? ''} />
                            <TextInput label="Name" readOnly value={employeeName(details)} />
                            <TextInput label="Date Hired" readOnly value={formatDate(details.dateHired)} />
                        </Group>

                        <Group grow>
                            <TextInput label="Position" readOnly value={details.positionName ?? ''} />
                            <TextInput label="Department" readOnly value={details.departmentName ?? ''} />
                            <TextInput label="Date Prepared" readOnly value={formatDate(details.dateCreated)} />
                            <TextInput
                                label="Effectivity Date"
                                readOnly
                                value={formatDate(details.effectiveDate)}
                            />
                        </Group>

                        <Divider my="xs" />

                        <Text size="sm">
                            This is to authorize <Text span fw={600}>{companyName}</Text> to make the following
                            salary deduction from my payroll:
                        </Text>

                        <Table withTableBorder withColumnBorders striped>
                            <Table.Thead>
                                <Table.Tr>
                                    <Table.Th w="45%">Category</Table.Th>
                                    <Table.Th>Details</Table.Th>
                                </Table.Tr>
                            </Table.Thead>
                            <Table.Tbody>
                                {deductionRows.map((row) => (
                                    <Table.Tr key={row.label}>
                                        <Table.Td fw={600}>{row.label}</Table.Td>
                                        <Table.Td>{row.value}</Table.Td>
                                    </Table.Tr>
                                ))}
                            </Table.Tbody>
                        </Table>

                        {canAct && (
                            <>
                                <Checkbox
                                    label="I Acknowledged"
                                    checked={acknowledged}
                                    onChange={(event) => setAcknowledged(event.currentTarget.checked)}
                                />

                                <Group grow mt="sm">
                                    <Button
                                        fullWidth
                                        variant="default"
                                        onClick={() => handleRequestAction('decline')}
                                        rightSection={<IconX size={16} />}
                                    >
                                        Decline
                                    </Button>
                                    <Button
                                        fullWidth
                                        color="green"
                                        onClick={() => handleRequestAction('acknowledge')}
                                        rightSection={<IconCheckFilled size={16} />}
                                    >
                                        Confirm
                                    </Button>
                                </Group>
                            </>
                        )}
                    </Stack>
                )}
            </Modal>

            <Modal
                title={
                    <ModalTitle
                        title={confirmAction === 'decline' ? 'Confirm Decline' : 'Confirm Submit'}
                    />
                }
                opened={confirmAction !== null}
                onClose={() => setConfirmAction(null)}
                withCloseButton={false}
                centered
            >
                <Alert variant="light" color="yellow" title="Confirmation" icon={<IconInfoCircle />}>
                    {confirmAction === 'decline'
                        ? 'Do you want to decline the ATD form?'
                        : 'Do you want to continue submitting this form?'}
                </Alert>

                <Group className="mt-5" grow>
                    <Button
                        fullWidth
                        variant="default"
                        onClick={() => setConfirmAction(null)}
                        rightSection={<IconX size={16} />}
                    >
                        Cancel
                    </Button>
                    <Button
                        fullWidth
                        color={confirmAction === 'decline' ? 'red' : 'green'}
                        onClick={handleConfirmAction}
                        loading={updating}
                        disabled={updating}
                        rightSection={<IconCheckFilled size={16} />}
                    >
                        {confirmAction === 'decline' ? 'Yes, Decline' : 'Yes, Submit'}
                    </Button>
                </Group>
            </Modal>
        </>
    );
};

export default AuthorityToDeductDetailsModal;
