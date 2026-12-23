import { Card, Group, SimpleGrid, Skeleton, Stack, Text, ThemeIcon } from '@mantine/core';
import { type Icon, IconArrowUpRight, IconSettings, IconThumbUp } from '@tabler/icons-react';
import { Link } from 'react-router-dom';

import { dashboardCardMeta } from '@features/Dashboard/constant';
import { useDashboardCards } from '@features/Dashboard/hooks/useDashboardCards';
import type { DashboardCardCount } from '@features/Dashboard/types';

import SectionTitle from '@shared/components/common/SectionTitle';
import TableRefreshControl from '@shared/components/common/TableRefreshControl';

type CardSectionProps = {
    title: string;
    subtitle: string;
    icon: Icon;
    items: DashboardCardCount[];
    fetching: boolean;
    lastUpdated: number | null;
    onRefresh: () => void;
    emptyMessage: string;
    /** Builds the card's destination route (applications vs approvals). */
    getPath: (key: DashboardCardCount['key']) => string;
};

const CardSectionSkeleton = () => (
    <SimpleGrid cols={{ base: 2, md: 3, lg: 4 }} spacing="md">
        {Array.from({ length: 4 }).map((_, index) => (
            <Card key={index} withBorder radius="md" padding="lg">
                <Skeleton height={44} width={44} radius="md" />

                <Stack gap="xs" mt="md">
                    <Skeleton height={34} width={60} />
                    <Skeleton height={14} width={100} />
                </Stack>
            </Card>
        ))}
    </SimpleGrid>
);

const CardSection = ({
    title,
    subtitle,
    icon: SectionIcon,
    items,
    fetching,
    lastUpdated,
    onRefresh,
    emptyMessage,
    getPath,
}: CardSectionProps) => (
    <Stack gap="md">
        <Group justify="space-between" gap="sm" wrap="nowrap">
            <Group gap="sm" wrap="nowrap">
                <ThemeIcon size={36} radius="md" variant="light">
                    <SectionIcon size={20} />
                </ThemeIcon>

                <SectionTitle title={title} subtitle={subtitle} mb="0" xs />
            </Group>

            <TableRefreshControl lastUpdated={lastUpdated} loading={fetching} onRefresh={onRefresh} />
        </Group>

        {fetching ? (
            <CardSectionSkeleton />
        ) : items.length === 0 ? (
            <Text size="sm" c="dimmed">
                {emptyMessage}
            </Text>
        ) : (
            <SimpleGrid cols={{ base: 2, md: 3, lg: 4 }} spacing="md">
                {items.map(({ key, count }) => {
                    const meta = dashboardCardMeta[key];

                    if (!meta) return null;

                    const CardIcon = meta.icon;

                    return (
                        <Card
                            key={key}
                            component={Link}
                            to={getPath(key)}
                            withBorder
                            radius="md"
                            padding="lg"
                            className="transition-transform duration-200 hover:-translate-y-0.5"
                        >
                            <Group justify="space-between" align="flex-start" wrap="nowrap">
                                <ThemeIcon size={44} radius="md" variant="light" color={meta.color}>
                                    <CardIcon size={24} />
                                </ThemeIcon>

                                <IconArrowUpRight size={18} color="var(--mantine-color-gray-6)" />
                            </Group>

                            <Text fz={{ base: 30, md: 36 }} fw={600} lh={1.1} mt="md" className="tabular-nums">
                                {Number(count).toLocaleString()}
                            </Text>

                            <Text size="sm" fw={500} mt={4}>
                                {meta.label}
                            </Text>

                            <Text size="xs" c="dimmed" mt={2}>
                                Get more details...
                            </Text>
                        </Card>
                    );
                })}
            </SimpleGrid>
        )}
    </Stack>
);

/**
 * Application / For Approval card rows from the Blade dashboard. Counts come
 * from the dashboard API, which also applies the employee's dashboard
 * customization and hides the For Approval row from non-approvers.
 */
const ApplicationCards = () => {
    const { applications, approvals, approver, fetching, lastUpdated, refresh } = useDashboardCards();

    return (
        <Stack gap="xl">
            <CardSection
                title="Applications"
                subtitle="Requests you filed that are still pending"
                icon={IconSettings}
                items={applications}
                fetching={fetching}
                lastUpdated={lastUpdated}
                onRefresh={refresh}
                emptyMessage="No pending applications to show."
                getPath={(key) => dashboardCardMeta[key].applicationPath}
            />

            {approver && (
                <CardSection
                    title="For Approval"
                    subtitle="Requests waiting for your action"
                    icon={IconThumbUp}
                    items={approvals}
                    fetching={fetching}
                    lastUpdated={lastUpdated}
                    onRefresh={refresh}
                    emptyMessage="No requests waiting for your approval."
                    getPath={(key) => dashboardCardMeta[key].approvalPath}
                />
            )}
        </Stack>
    );
};

export default ApplicationCards;
