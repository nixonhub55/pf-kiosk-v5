import { lazy, Suspense, useState } from 'react';

import { Box, Card, Center, Divider, Group, Loader, Tabs } from '@mantine/core';

import PageTitle from '@shared/components/common/PageTitle';
import MenuPageSelect from '@shared/components/feature/MenuPageSelect';
import TabsTab from '@shared/components/ui/TabsTab';
import { useBreakpoint } from '@shared/hooks/useBreakpoint';

const PendingHRDCertApplicationTable = lazy(
    () => import('@features/Applications/components/HRDCertificate/components/PendingHRDCertApplicationTable')
);

const HRDCertApplicationHistoryTable = lazy(
    () => import('@features/Applications/components/HRDCertificate/components/HRDCertApplicationHistoryTable')
);

const pages = [
    {
        label: 'Pending',
        component: PendingHRDCertApplicationTable,
        fallback: (
            <Center h={200}>
                <Loader size="sm" />
            </Center>
        ),
    },
    {
        label: 'History',
        component: HRDCertApplicationHistoryTable,
        fallback: (
            <Center h={200}>
                <Loader size="sm" />
            </Center>
        ),
    },
];

const HRDCertificatePage = () => {
    const [activeTab, setActiveTab] = useState<string | null>('1');

    return (
        <Card padding="lg" radius={20} withBorder>
            <Tabs variant="pills" value={activeTab} onChange={setActiveTab}>
                <Group wrap="nowrap" align={useBreakpoint(950) ? 'center' : 'flex-start'}>
                    <Box className="flex-1">
                        <PageTitle
                            title="HRD Certificate Applications"
                            subtitle="View your pending HRD certificate applications and history"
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
                            label="HRDCertificate Applications"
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

export default HRDCertificatePage;
