import { ApprovalWizard } from '@shared/components/common/ApprovalWizard';
import type { ApprovalWizardStep } from '@shared/components/common/ApprovalWizard';
import { useEffect, useState } from 'react';

import { Alert, Center, Divider, Group, Loader, Modal, SimpleGrid, Stack, Text } from '@mantine/core';
import { IconAlertTriangle, IconInfoCircle } from '@tabler/icons-react';

import { dashboardCardMeta } from '@features/Dashboard/constant';
import { getDashboardScheduleEventDetailsService } from '@features/Dashboard/services/dashboard.service';
import type { DashboardEventDetails, DashboardScheduleEvent } from '@features/Dashboard/types';

type ScheduleEventDetailsModalProps = {
    opened: boolean;
    event: DashboardScheduleEvent | null;
    onClose: () => void;
};

type FieldSpec = {
    label: string;
    keys: string[];
    joinWith?: string;
};

/**
 * Display names per switch. The SP's appDoc values are lowercase and
 * unspaced ('timeentry', 'officialbusiness'), so the modal title uses the
 * dashboard card labels instead.
 */
const SWITCH_LABELS: Record<number, string> = {
    0: dashboardCardMeta.overtime.label,
    1: dashboardCardMeta.leave.label,
    2: dashboardCardMeta['time-adjustment'].label,
    3: dashboardCardMeta['official-business'].label,
    4: dashboardCardMeta.offset.label,
    5: dashboardCardMeta['time-entry'].label,
};

/**
 * Fields shown per application type, mirroring the Blade hist_details view
 * (layouts/tabs/hist_details.blade.php). Empty values are dropped.
 */
const FIELD_MAP: Record<number, FieldSpec[]> = {
    0: [
        { label: 'Application Number', keys: ['otAppNo'] },
        { label: 'Application Date', keys: ['otAppDate'] },
        { label: 'Cost Center', keys: ['otCosCenter', 'costName'] },
        { label: 'Employee ID', keys: ['otID'] },
        { label: 'Employee Name', keys: ['otName'] },
        { label: 'Department', keys: ['department', 'departmentName'] },
        { label: 'OT Date', keys: ['otDate'] },
        { label: 'Time', keys: ['otTimeFrom', 'otTimeTo'], joinWith: ' To ' },
        { label: 'OT Total Hours', keys: ['otTotHours'] },
        { label: 'OT Reason', keys: ['otReason'] },
    ],
    1: [
        { label: 'Application Number', keys: ['laAppNo'] },
        { label: 'Application Date', keys: ['laAppDate'] },
        { label: 'Cost Center', keys: ['costName', 'laCosCenter'] },
        { label: 'Employee ID', keys: ['laID'] },
        { label: 'Employee Name', keys: ['laName'] },
        { label: 'Department', keys: ['departmentName'] },
        { label: 'Leave Type', keys: ['laType'] },
        { label: 'Balance', keys: ['laBalance'] },
        { label: 'Location', keys: ['locationName'] },
        { label: 'Date From', keys: ['laDateFrom'] },
        { label: 'Date To', keys: ['laDateTo'] },
        { label: 'Leave Reason', keys: ['laReason'] },
    ],
    2: [
        { label: 'Application Number', keys: ['taAppNo'] },
        { label: 'Application Date', keys: ['taAppDate'] },
        { label: 'Cost Center', keys: ['costName', 'taCosCenter'] },
        { label: 'Employee ID', keys: ['taID'] },
        { label: 'Employee Name', keys: ['taName'] },
        { label: 'Department', keys: ['departmentName'] },
        { label: 'Date Adjustment', keys: ['taDate'] },
        { label: 'Adjustment Type', keys: ['taType'] },
        { label: 'Adjustment Time', keys: ['taTime'] },
        { label: 'Adjustment Reason', keys: ['taReason'] },
    ],
    3: [
        { label: 'Application Number', keys: ['obAppNo'] },
        { label: 'Application Date', keys: ['obAppDate'] },
        { label: 'Cost Center', keys: ['costName', 'obCosCenter'] },
        { label: 'Employee ID', keys: ['obID'] },
        { label: 'Employee Name', keys: ['obName'] },
        { label: 'Department', keys: ['departmentName'] },
        { label: 'OB Type', keys: ['obType'] },
        { label: 'Date From', keys: ['obDateFrom'] },
        { label: 'Date To', keys: ['obDateTo'] },
        { label: 'Location', keys: ['obLocation', 'locationName'] },
        { label: 'Time', keys: ['obTimeFrom', 'obTimeTo'], joinWith: ' To ' },
        { label: 'Reason', keys: ['obReason'] },
    ],
    4: [
        { label: 'Application Number', keys: ['osAppNo'] },
        { label: 'Application Date', keys: ['osAppDate'] },
        { label: 'Cost Center', keys: ['osCosCenter', 'costName'] },
        { label: 'Employee ID', keys: ['osID'] },
        { label: 'Employee Name', keys: ['osName'] },
        { label: 'Department', keys: ['department', 'departmentName'] },
        { label: 'Offset Type', keys: ['osType'] },
        { label: 'Offset Date From', keys: ['osDateFrom'] },
        { label: 'Offset Date To', keys: ['osDateTo'] },
        { label: 'Location', keys: ['locationName'] },
        { label: 'Offset Time From', keys: ['osTimeFrom'] },
        { label: 'Offset Time To', keys: ['osTimeTo'] },
        { label: 'Reason', keys: ['osReason'] },
    ],
    5: [
        { label: 'Application Number', keys: ['teAppNo'] },
        { label: 'Application Date', keys: ['teAppDate'] },
        { label: 'Cost Center', keys: ['costName', 'teCosCenter'] },
        { label: 'Employee ID', keys: ['teID'] },
        { label: 'Employee Name', keys: ['teName'] },
        { label: 'Department', keys: ['departmentName'] },
        { label: 'Date Adjustment', keys: ['teDate'] },
        { label: 'Adjustment Type', keys: ['teType'] },
        { label: 'Adjustment Time', keys: ['teTime'] },
        { label: 'Location', keys: ['teLocation', 'locationName'] },
        { label: 'Adjustment Reason', keys: ['teReason'] },
    ],
};

const fieldValue = (details: NonNullable<DashboardEventDetails>, spec: FieldSpec): string => {
    const values = spec.keys
        .map((key) => details[key])
        .filter((value) => value !== null && value !== undefined && String(value).trim() !== '')
        .map(String);

    return values.join(spec.joinWith ?? ' ');
};

const ScheduleEventDetailsModal = ({ opened, event, onClose }: ScheduleEventDetailsModalProps) => {
    const [details, setDetails] = useState<DashboardEventDetails>(null);
    const [steps, setSteps] = useState<ApprovalWizardStep[]>([]);
    const [loading, setLoading] = useState(false);
    const [failed, setFailed] = useState(false);

    useEffect(() => {
        if (!opened || !event) return;

        let cancelled = false;

        setLoading(true);
        setFailed(false);
        setDetails(null);
        setSteps([]);

        getDashboardScheduleEventDetailsService(event)
            .then((data) => {
                if (cancelled) return;
                setDetails(data.details);
                setSteps(data.steps);
            })
            .catch(() => {
                if (!cancelled) setFailed(true);
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });

        return () => {
            cancelled = true;
        };
    }, [opened, event]);

    const fields = event && details ? (FIELD_MAP[event.switch] ?? []) : [];
    const rows = fields
        .map((spec) => ({ label: spec.label, value: fieldValue(details as NonNullable<DashboardEventDetails>, spec) }))
        .filter((row) => row.value !== '');

    return (
        <Modal
            opened={opened}
            onClose={onClose}
            title={`${(event && SWITCH_LABELS[event.switch]) || event?.appDoc || ''} Application Details`}
            size="lg"
            centered
        >
            {loading ? (
                <Center py="xl">
                    <Loader />
                </Center>
            ) : failed || !details ? (
                <Alert icon={<IconAlertTriangle size={18} />} color="red" variant="light">
                    Failed to load the application details.
                </Alert>
            ) : (
                <Stack gap="md">
                    <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
                        {rows.map((row) => (
                            <Stack key={row.label} gap={2}>
                                <Text size="xs" c="dimmed" fw={600}>
                                    {row.label}
                                </Text>

                                <Text size="sm">{row.value}</Text>
                            </Stack>
                        ))}
                    </SimpleGrid>

                    {typeof details.r_decision === 'string' && details.r_decision === 'D' && details.r_remarks ? (
                        <Alert icon={<IconInfoCircle size={18} />} color="red" variant="light" title="Checker Remarks">
                            {String(details.r_remarks)}
                        </Alert>
                    ) : null}

                    <Divider />

                    <Group justify="space-between" gap="sm">
                        <Text size="sm">
                            <Text component="span" fw={600}>
                                Last Checked By:{' '}
                            </Text>
                            {typeof details.r_approverName === 'string' && details.r_approverName
                                ? details.r_approverName
                                : '—'}
                        </Text>

                        <Text size="sm">
                            <Text component="span" fw={600}>
                                Checked Date:{' '}
                            </Text>
                            {typeof details.r_approvedDate === 'string' && details.r_approvedDate
                                ? details.r_approvedDate
                                : '—'}
                        </Text>
                    </Group>
                </Stack>
            )}
            <ApprovalWizard steps={steps} />
        </Modal>
    );
};

export default ScheduleEventDetailsModal;
