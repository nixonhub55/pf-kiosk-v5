import { lazy, Suspense, useState } from 'react';

import { Box, Card, Center, Divider, Group, Loader, Tabs } from '@mantine/core';

import PageTitle from '@shared/components/common/PageTitle';
import MenuPageSelect from '@shared/components/feature/MenuPageSelect';
import TabsTab from '@shared/components/ui/TabsTab';
import { useBreakpoint } from '@shared/hooks/useBreakpoint';

const PendingATDApplicationTable = lazy(
    () => import('@features/Applications/components/AuthorityToDeduct/components/PendingATDApplicationTable')
);

const ATDApplicationHistoryTable = lazy(
    () => import('@features/Applications/components/AuthorityToDeduct/components/ATDApplicationHistoryTable')
);

const pages = [
    {
        label: 'Pending',
        component: PendingATDApplicationTable,
        fallback: (
            <Center h={200}>
                <Loader size="sm" />
            </Center>
        ),
    },
    {
        label: 'History',
        component: ATDApplicationHistoryTable,
        fallback: (
            <Center h={200}>
                <Loader size="sm" />
            </Center>
        ),
    },
];

const AuthorityToDeductPage = () => {
    const [activeTab, setActiveTab] = useState<string | null>('1');

    return (
        <Card padding="lg" radius={20} withBorder>
            <Tabs variant="pills" value={activeTab} onChange={setActiveTab}>
                <Group wrap="nowrap" align={useBreakpoint(950) ? 'center' : 'flex-start'}>
                    <Box className="flex-1">
                        <PageTitle
                            title="Authority To Deduct Applications"
                            subtitle="View your pending authority to deduct applications and history"
                            order={3}
                        />
                    </Box>

                    {useBreakpoint(950) ? (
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
                            label="Authority to Deduct Applications"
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

export default AuthorityToDeductPage;
