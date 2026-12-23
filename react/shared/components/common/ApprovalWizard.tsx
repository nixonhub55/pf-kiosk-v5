import { Badge, Card, Group, Stack, Text, Title } from '@mantine/core';
import { IconFlagCheck } from '@tabler/icons-react';

export interface ApprovalWizardStep {
    Stage?: string | null;
    approverName?: string | null;
    decision?: string | null;
    approvedDate?: string | null;
    remarks?: string | null;
    templateLineId?: number | string | null;
}

const statuses: Record<string, { label: string; color: string }> = {
    A: { label: 'Approved', color: 'green' },
    D: { label: 'Rejected', color: 'red' },
    C: { label: 'Cancelled', color: 'gray' },
    F: { label: 'For Approval', color: 'blue' },
    P: { label: 'Pending', color: 'yellow' },
};

const isApprovalMovement = (value: unknown): boolean =>
    typeof value === 'string' && ['A', 'APPROVED', 'D', 'REJECTED'].includes(value.trim().toUpperCase());

export const hasApprovalMovement = (steps?: ApprovalWizardStep[], row?: object): boolean =>
    Boolean(steps?.some((step) => isApprovalMovement(step.decision)
        || Boolean(step.approvedDate && !step.approvedDate.startsWith('0000-00-00')))
        || (row && Object.entries(row).some(([key, value]) => /status$/i.test(key) && isApprovalMovement(value))));

export const ApprovalWizard = ({ steps }: { steps?: ApprovalWizardStep[] }) => {
    if (!steps || steps.length < 2) return null;

    const orderedSteps = [...steps].sort((first, second) => Number(first.templateLineId ?? 0) - Number(second.templateLineId ?? 0));

    return (
        <Card component="section" aria-label="Application Wizard" withBorder mt="md" padding="md">
            <Title order={4} size="sm" mb="sm">Application Wizard</Title>
            <Stack component="ol" gap="xs" m={0} p={0} style={{ listStyle: 'none' }}>
                {orderedSteps.map((step, index) => {
                    const number = step.templateLineId || index + 1;
                    const decision = step.decision?.trim();
                    const status = decision ? (statuses[decision] ?? { label: decision, color: 'gray' }) : statuses.P;

                    return (
                        <Card component="li" key={index} withBorder padding="sm">
                            <Group justify="space-between" gap="xs">
                                <Group gap="xs">
                                    <Badge color={status.color} circle aria-label={String(number)}>{number}</Badge>
                                    <Text size="sm" fw={600}>{step.Stage?.trim() || 'Approval'}</Text>
                                </Group>
                                <Badge color={status.color} variant="light">{status.label}</Badge>
                            </Group>
                            {(step.approverName || step.approvedDate) && (
                                <Text size="xs" c="dimmed" mt="xs">
                                    {[step.approverName, step.approvedDate].filter(Boolean).join(' · ')}
                                </Text>
                            )}
                            {step.remarks && <Text size="sm" mt="xs" style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{step.remarks}</Text>}
                        </Card>
                    );
                })}
                <Group gap="xs" c="cyan" aria-label="End of approval route">
                    <IconFlagCheck size={20} />
                    <Text size="xs">End of approval route</Text>
                </Group>
            </Stack>
        </Card>
    );
};
