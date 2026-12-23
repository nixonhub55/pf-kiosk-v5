import { Card, Group, Skeleton, Stack, ThemeIcon } from '@mantine/core';
import type { Icon } from '@tabler/icons-react';
import type { ReactNode } from 'react';

import SectionTitle from '@shared/components/common/SectionTitle';
import TableRefreshControl from '@shared/components/common/TableRefreshControl';

type DashboardWidgetCardProps = {
    /** Anchor id for the widget jump-navigation chips. */
    id?: string;
    title: string;
    subtitle?: string;
    icon: Icon;
    /** null while the first fetch is in flight; false hides the widget. */
    visible: boolean | null;
    fetching: boolean;
    lastUpdated: number | null;
    onRefresh: () => void;
    /** Header filters, rendered before the refresh control. */
    filters?: ReactNode;
    children: ReactNode;
};

/**
 * Shell for the migrated Blade dashboard widgets: icon + title on the left,
 * filters and the standard refresh control on the right. Renders nothing
 * until the API confirms the widget is visible in customization.
 */
const DashboardWidgetCard = ({
    id,
    title,
    subtitle,
    icon: CardIcon,
    visible,
    fetching,
    lastUpdated,
    onRefresh,
    filters,
    children,
}: DashboardWidgetCardProps) => {
    if (visible === false) return null;

    return (
        <Card withBorder radius="md" padding="lg" id={id} style={id ? { scrollMarginTop: 90 } : undefined}>
            <Stack gap="md">
                <Group justify="space-between" gap="sm" wrap="nowrap">
                    <Group gap="sm" wrap="nowrap">
                        <ThemeIcon size={36} radius="md" variant="light">
                            <CardIcon size={20} />
                        </ThemeIcon>

                        <SectionTitle title={title} subtitle={subtitle} mb="0" xs />
                    </Group>

                    <Group gap="sm" wrap="nowrap">
                        <TableRefreshControl lastUpdated={lastUpdated} loading={fetching} onRefresh={onRefresh} />

                        {filters}
                    </Group>
                </Group>

                {visible === null ? (
                    <Stack gap="sm">
                        <Skeleton height={16} />
                        <Skeleton height={16} />
                        <Skeleton height={16} width="70%" />
                    </Stack>
                ) : (
                    children
                )}
            </Stack>
        </Card>
    );
};

export default DashboardWidgetCard;
