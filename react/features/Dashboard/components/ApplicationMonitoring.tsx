import { BarChart, PieChart } from '@mantine/charts';
import { Badge, Card, Center, Group, SimpleGrid, Skeleton, Stack, Text, ThemeIcon } from '@mantine/core';
import { IconChartPie2 } from '@tabler/icons-react';

import WidgetEmptyState from '@features/Dashboard/components/shared/WidgetEmptyState';
import { dashboardCardMeta } from '@features/Dashboard/constant';
import { useDashboardMonitoring } from '@features/Dashboard/hooks/useDashboardMonitoring';
import type { DashboardMonitoringCounts, DashboardMonitoringTotal } from '@features/Dashboard/types';

import SectionTitle from '@shared/components/common/SectionTitle';
import TableRefreshControl from '@shared/components/common/TableRefreshControl';

const STATUS_SEGMENTS: { name: string; key: 'approve' | 'decline' | 'pending' | 'cancel'; color: string }[] = [
    { name: 'Approved', key: 'approve', color: 'green.6' },
    { name: 'Declined', key: 'decline', color: 'red.6' },
    { name: 'Pending', key: 'pending', color: 'yellow.6' },
    { name: 'Cancelled', key: 'cancel', color: 'gray.5' },
];

type MonitoringPieCardProps = {
    counts: DashboardMonitoringCounts;
};

const MonitoringPieCard = ({ counts }: MonitoringPieCardProps) => {
    const meta = dashboardCardMeta[counts.key];

    if (!meta) return null;

    const CardIcon = meta.icon;
    const total = counts.approve + counts.decline + counts.pending + counts.cancel;

    return (
        <Card withBorder radius="md" padding="lg">
            <Group justify="space-between" gap="sm" wrap="nowrap" mb="md">
                <Group gap="sm" wrap="nowrap">
                    <ThemeIcon size={36} radius="md" variant="light" color={meta.color}>
                        <CardIcon size={20} />
                    </ThemeIcon>

                    <Text fw={600}>{meta.label}</Text>
                </Group>

                <Badge variant="light" radius="sm">
                    {total} total
                </Badge>
            </Group>

            {total === 0 ? (
                <WidgetEmptyState
                    title="No applications yet"
                    description="Received applications will appear here once filed."
                    height={180}
                    themeIconSize={52}
                />
            ) : (
                <Center>
                    <PieChart
                        // Zero-count statuses are dropped so they don't
                        // render as stray "0%" labels on the pie.
                        data={STATUS_SEGMENTS.filter((segment) => counts[segment.key] > 0).map((segment) => ({
                            name: segment.name,
                            value: counts[segment.key],
                            color: segment.color,
                        }))}
                        size={190}
                        withLabels
                        labelsType="percent"
                        labelsPosition="inside"
                        withLegend
                        withTooltip
                    />
                </Center>
            )}
        </Card>
    );
};

type TotalApplicationsCardProps = {
    totals: DashboardMonitoringTotal[];
};

/** Total applications received per type for the current cut-off (Blade bar chart). */
const TotalApplicationsCard = ({ totals }: TotalApplicationsCardProps) => {
    const data = totals.map((item) => ({
        type: dashboardCardMeta[item.key]?.label ?? item.key,
        Applications: item.count,
    }));

    const hasData = data.some((item) => item.Applications > 0);

    return (
        <Card withBorder radius="md" padding="lg">
            <SectionTitle
                title="Total Employee Application Received Per Cut-Off"
                subtitle="Applications received per type"
                mb="md"
                xs
            />

            {hasData ? (
                <BarChart
                    h={300}
                    data={data}
                    dataKey="type"
                    series={[{ name: 'Applications', color: 'blue.6' }]}
                    withLegend={false}
                    withBarValueLabel
                />
            ) : (
                <WidgetEmptyState
                    title="No applications received"
                    description="Received applications will appear here once filed."
                    height={220}
                />
            )}
        </Card>
    );
};

/**
 * Application Monitoring per Cut-Off from the Blade dashboard: one pie per
 * application type (approved / declined / pending / cancelled counts for
 * applications awaiting this approver) plus the totals bar. Both are
 * approver-only in Blade; customization controls visibility within that
 * audience.
 */
const ApplicationMonitoring = () => {
    const { monitoring, totals, fetching, lastUpdated, refresh } = useDashboardMonitoring();
    if (!fetching && monitoring.length === 0 && !totals) return null;

    return (
        <Stack gap="md">
            <Group justify="space-between" gap="sm" wrap="nowrap">
                <Group gap="sm" wrap="nowrap">
                    <ThemeIcon size={36} radius="md" variant="light">
                        <IconChartPie2 size={20} />
                    </ThemeIcon>

                    <SectionTitle
                        title="Application Monitoring per Cut-Off"
                        subtitle="Received applications by status, per type"
                        mb="0"
                        xs
                    />
                </Group>

                <TableRefreshControl lastUpdated={lastUpdated} loading={fetching} onRefresh={refresh} />
            </Group>

            {fetching ? (
                <Stack gap="md" aria-label="Loading application monitoring">
                    <SimpleGrid cols={{ base: 1, md: 2, xl: 3 }} spacing="md">
                        {Array.from({ length: 3 }).map((_, index) => (
                            <Card key={index} withBorder radius="md" padding="lg">
                                <Group justify="space-between" mb="md">
                                    <Skeleton height={22} width="55%" />
                                    <Skeleton height={22} width={64} />
                                </Group>
                                <Center>
                                    <Skeleton circle height={190} width={190} />
                                </Center>
                            </Card>
                        ))}
                    </SimpleGrid>
                    <Card withBorder radius="md" padding="lg">
                        <Skeleton height={22} width={280} mb="md" />
                        <Skeleton height={300} />
                    </Card>
                </Stack>
            ) : (
                <>
                    {monitoring.length > 0 && (
                        <SimpleGrid cols={{ base: 1, md: 2, xl: 3 }} spacing="md">
                            {monitoring.map((counts) => (
                                <MonitoringPieCard key={counts.key} counts={counts} />
                            ))}
                        </SimpleGrid>
                    )}

                    {totals && <TotalApplicationsCard totals={totals} />}
                </>
            )}
        </Stack>
    );
};

export default ApplicationMonitoring;
