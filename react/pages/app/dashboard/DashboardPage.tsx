import { lazy, Suspense, useState } from 'react';

import { Badge, Box, Button, Group, Stack, Tabs, Text, ThemeIcon, Title } from '@mantine/core';
import { IconCalendarCheck, IconChartPie2, IconHandClick, IconLayoutDashboard } from '@tabler/icons-react';
import { clsx } from 'clsx';

import { useAuthStore } from '@features/Auth/store';
import Announcement from '@features/Dashboard/components/Announcement';
import ApplicationCards from '@features/Dashboard/components/ApplicationCards';
import ApplicationMonitoring from '@features/Dashboard/components/ApplicationMonitoring';
import ScheduleCalendar from '@features/Dashboard/components/ScheduleCalendar';
import DashboardPreferences from '@features/Dashboard/components/DashboardPreferences';
import DashboardWidgets from '@features/Dashboard/components/widgets/DashboardWidgets';
import { useDashboardCards } from '@features/Dashboard/hooks/useDashboardCards';

import DashboardDateTime from '@shared/components/common/DashboardDateTime';
import { useLayoutBreakpoint } from '@shared/hooks/useLayoutBreakpoint';
import { useThemeStore } from '@shared/store/theme.store';

const FaceGeometryModal = lazy(() => import('@features/Dashboard/components/FaceGeometryModal'));

const defaultTabs = [
    {
        label: 'Dashboard',
        value: 'dashboard',
        icon: IconLayoutDashboard,
    },

    {
        label: 'Schedule',
        value: 'schedule',
        icon: IconCalendarCheck,
    },

    {
        label: 'Monitoring',
        value: 'monitoring',
        icon: IconChartPie2,
    },
];

const DashboardPage = () => {
    const [geometryOpened, setGeometryOpened] = useState(false);
    const { user } = useAuthStore();
    const primaryColor = useThemeStore((s) => s.primaryColor);
    const colorScheme = useThemeStore((s) => s.colorScheme);

    const { mobile } = useLayoutBreakpoint();
    const { approver } = useDashboardCards();
    const visibleTabs = defaultTabs.filter((tab) => tab.value !== 'monitoring' || approver);

    return (
        <>
            <Box className="p-2 md:p-0">
                <Group justify="space-between" mb="md">
                    <Group align="center" gap="sm">
                        {!mobile && (
                            <ThemeIcon size={45} radius="md" variant="white" className="animate-pulse">
                                <IconHandClick />
                            </ThemeIcon>
                        )}

                        <Stack gap={0} mb={0}>
                            <Title c={primaryColor} order={mobile ? 2 : 1}>{`Welcome back, ${user?.name}!`}</Title>
                            <Text size="sm" c="dimmed">
                                See today’s updates and key metrics
                            </Text>
                        </Stack>
                    </Group>
                    <Group gap="xs">
                        <Badge variant="light" radius="sm">
                            Today
                        </Badge>
                        <DashboardDateTime />
                        <Button variant="default" size="compact-sm" onClick={() => setGeometryOpened(true)}>Face geometry</Button>
                        <DashboardPreferences />
                    </Group>
                </Group>

                <Tabs defaultValue="dashboard">
                    <Tabs.List mb="lg" grow={mobile}>
                        {visibleTabs.map(({ label, value, icon: Icon }) => (
                            <Tabs.Tab
                                key={value}
                                value={value}
                                leftSection={<Icon size={16} />}
                                className={clsx(
                                    'font-semibold! text-xs! md:text-sm! text-gray-500! px-1.5! md:px-4!',
                                    colorScheme === 'dark'
                                        ? 'data-active:text-(--mantine-color-gray-4)!'
                                        : 'data-active:text-(--mantine-color-gray-8)!'
                                )}
                            >
                                {label}
                            </Tabs.Tab>
                        ))}
                    </Tabs.List>

                    <Tabs.Panel value="dashboard" keepMounted>
                        <Stack gap="xl">
                            <Announcement />
                            <ApplicationCards />
                            <DashboardWidgets />
                        </Stack>
                    </Tabs.Panel>

                    <Tabs.Panel value="schedule" keepMounted>
                        <ScheduleCalendar />
                    </Tabs.Panel>

                    {approver && (
                        <Tabs.Panel value="monitoring" keepMounted>
                            <ApplicationMonitoring />
                        </Tabs.Panel>
                    )}
                </Tabs>
                {geometryOpened && (
                    <Suspense fallback={null}>
                        <FaceGeometryModal opened={geometryOpened} onClose={() => setGeometryOpened(false)} />
                    </Suspense>
                )}
            </Box>
        </>
    );
};

export default DashboardPage;
