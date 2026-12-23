import { useEffect, useState } from 'react';

import { Button, Group, Loader, Modal, NativeSelect, Stack, Table, Text, Textarea } from '@mantine/core';
import { IconCheckFilled } from '@tabler/icons-react';
import toast from 'react-hot-toast';

import { parseSPErrorMessage } from '@features/ForApproval/components/ClearanceForm/services';
import { useClearanceFormApprovalStore } from '@features/ForApproval/components/ClearanceForm/store';
import type { ApprovalClearanceDetailRow } from '@features/ForApproval/components/ClearanceForm/types';

import ModalTitle from '@shared/components/common/ModalTitle';

type ClearanceFormApprovalDetailsModalProps = {
    opened: boolean;
    encId: string | null;
    cfId: string | null;
    allowAction?: boolean;
    onClose: () => void;
    onActionComplete?: () => void;
};

type EditableRow = ApprovalClearanceDetailRow & { status: string; remarks: string };

const ClearanceFormApprovalDetailsModal = ({
    opened,
    encId,
    cfId,
    allowAction = false,
    onClose,
    onActionComplete,
}: ClearanceFormApprovalDetailsModalProps) => {
    const fetchingDetails = useClearanceFormApprovalStore((s) => s.fetchingDetails);
    const fetchDetails = useClearanceFormApprovalStore((s) => s.fetchDetails);
    const respond = useClearanceFormApprovalStore((s) => s.respond);
    const updating = useClearanceFormApprovalStore((s) => s.updating);

    const [rows, setRows] = useState<EditableRow[]>([]);

    useEffect(() => {
        if (!opened || !encId || !cfId) return;

        fetchDetails(encId, cfId)
            .then((data) =>
                setRows(
                    (data.details?.rows ?? []).map((row) => ({
                        ...row,
                        status: row.cfStatus ?? '',
                        remarks: row.cfRemarks ?? '',
                    }))
                )
            )
            .catch(() => toast.error('Failed to load clearance application details.'));
    }, [opened, encId, cfId, fetchDetails]);

    const isLocked = (row: EditableRow) => Boolean(row.cfApprovedDateTime || row.cfDateModified);

    const handleSave = async () => {
        if (!encId || !cfId || updating) return;

        try {
            const result = await respond({
                id: encId,
                cfId,
                clearance: rows.map((row) => ({ status: row.status, remarks: row.remarks })),
            });

            if (Number(result.num) !== 0) {
                toast.error(parseSPErrorMessage(result));
                return;
            }

            toast.success('Clearance statuses saved successfully.');
            onActionComplete?.();
            onClose();
        } catch {
            toast.error('Failed to save clearance statuses. Please try again.');
        }
    };

    return (
        <Modal
            title={<ModalTitle title="Clearance Form Application Details" />}
            opened={opened}
            onClose={onClose}
            size={900}
            centered
        >
            {fetchingDetails && rows.length === 0 ? (
                <Group justify="center" py="xl">
                    <Loader size="sm" />
                </Group>
            ) : rows.length === 0 ? (
                <Text size="sm" c="dimmed" ta="center" py="xl">
                    No details found for this application.
                </Text>
            ) : (
                <Stack gap="md">
                    <Table.ScrollContainer minWidth={700}>
                        <Table withTableBorder withColumnBorders>
                            <Table.Thead>
                                <Table.Tr>
                                    <Table.Th>Department / Division</Table.Th>
                                    <Table.Th>Item(s) for Clearing</Table.Th>
                                    <Table.Th>Comments</Table.Th>
                                    <Table.Th w={140}>Status</Table.Th>
                                    <Table.Th>Cleared By / Date</Table.Th>
                                </Table.Tr>
                            </Table.Thead>
                            <Table.Tbody>
                                {rows.map((row, index) => {
                                    const locked = !allowAction || isLocked(row);

                                    return (
                                        <Table.Tr key={`${row.departmentName ?? index}-${index}`}>
                                            <Table.Td>{row.departmentName ?? '—'}</Table.Td>
                                            <Table.Td>{row.cfClearanceItems ?? '—'}</Table.Td>
                                            <Table.Td>
                                                <Textarea
                                                    autosize
                                                    maxLength={100}
                                                    readOnly={locked}
                                                    disabled={locked}
                                                    value={row.remarks}
                                                    onChange={(event) =>
                                                        setRows((prev) =>
                                                            prev.map((r, i) =>
                                                                i === index
                                                                    ? { ...r, remarks: event.currentTarget.value }
                                                                    : r
                                                            )
                                                        )
                                                    }
                                                />
                                            </Table.Td>
                                            <Table.Td>
                                                <NativeSelect
                                                    disabled={locked}
                                                    value={row.status}
                                                    onChange={(event) =>
                                                        setRows((prev) =>
                                                            prev.map((r, i) =>
                                                                i === index
                                                                    ? { ...r, status: event.currentTarget.value }
                                                                    : r
                                                            )
                                                        )
                                                    }
                                                    data={[
                                                        { value: '', label: 'Select option' },
                                                        { value: 'A', label: 'Approved' },
                                                        { value: 'D', label: 'Denied' },
                                                    ]}
                                                />
                                            </Table.Td>
                                            <Table.Td>
                                                {row.cfDateModified
                                                    ? `${row.cfApproverName ?? '—'} / ${row.cfApprovedDateTime ?? '—'}`
                                                    : 'N/A'}
                                            </Table.Td>
                                        </Table.Tr>
                                    );
                                })}
                            </Table.Tbody>
                        </Table>
                    </Table.ScrollContainer>

                    {allowAction && (
                        <Group justify="flex-end">
                            <Button
                                color="green"
                                loading={updating}
                                disabled={updating}
                                onClick={handleSave}
                                leftSection={<IconCheckFilled size={16} />}
                            >
                                Save
                            </Button>
                        </Group>
                    )}
                </Stack>
            )}
        </Modal>
    );
};

export default ClearanceFormApprovalDetailsModal;
