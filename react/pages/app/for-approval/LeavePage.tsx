import { lazy, Suspense, useState } from 'react';

import { Box, Card, Center, Divider, Group, Loader, Tabs } from '@mantine/core';

import PageTitle from '@shared/components/common/PageTitle';
import MenuPageSelect from '@shared/components/feature/MenuPageSelect';
import TabsTab from '@shared/components/ui/TabsTab';
import { useBreakpoint } from '@shared/hooks/useBreakpoint';

const PendingLeaveApplicationTable = lazy(
    () => import('@features/ForApproval/components/Leave/components/PendingLeaveApplicationTable')
);

const LeaveApplicationHistoryTable = lazy(
    () => import('@features/ForApproval/components/Leave/components/LeaveApplicationHistoryTable')
);

const pages = [
    {
        label: 'Pending',
        component: PendingLeaveApplicationTable,
        fallback: (
            <Center h={200}>
                <Loader size="sm" />
            </Center>
        ),
    },
    {
        label: 'History',
        component: LeaveApplicationHistoryTable,
        fallback: (
            <Center h={200}>
                <Loader size="sm" />
            </Center>
        ),
    },
];

const LeavePage = () => {
    const [activeTab, setActiveTab] = useState<string | null>('1');
    const isWide = useBreakpoint(950);

    return (
        <Card padding="lg" radius={20} withBorder>
            <Tabs variant="pills" value={activeTab} onChange={setActiveTab}>
                <Group wrap="nowrap" align={isWide ? 'center' : 'flex-start'}>
                    <Box className="flex-1">
                        <PageTitle
                            title="Leave For Approval"
                            subtitle="View pending leave applications and history"
                            order={3}
                        />
                    </Box>

                    {isWide ? (
                        <Tabs.List grow justify="space-between" bg="gray.1" className="rounded-lg">
                            {pages.map((page, index) => {
                                const isFirst = index === 0;
                                const isLast = index === pages.length - 1;

                                return (
                                    <TabsTab
                                        label={page.label}
                                        isFirst={isFirst}
                                        isLast={isLast}
                                        key={index}
                                        value={(index + 1).toString()}
                                    />
                                );
                            })}
                        </Tabs.List>
                    ) : (
                        <MenuPageSelect
                            pages={pages}
                            label="Leave For Approval"
                            value={activeTab}
                            onChange={setActiveTab}
                        />
                    )}
                </Group>

                <Divider my="lg" />

                {pages.map((page, index) => {
                    const tabValue = (index + 1).toString();

                    return (
                        <Tabs.Panel key={index} value={tabValue} keepMounted>
                            <div className="space-y-6">
                                <Suspense fallback={page.fallback}>
                                    <page.component />
                                </Suspense>
                            </div>
                        </Tabs.Panel>
                    );
                })}
            </Tabs>
        </Card>
    );
};

export default LeavePage;
