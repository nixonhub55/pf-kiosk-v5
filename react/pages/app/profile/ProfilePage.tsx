import { lazy, Suspense, useEffect, useMemo, useState } from 'react';

import { Badge, Box, Button, Card, Center, Collapse, Group, Indicator, Loader, Scroller, Tabs } from '@mantine/core';
import { useForm } from '@mantine/form';
import { useDisclosure } from '@mantine/hooks';
import { IconArrowBadgeLeftFilled, IconArrowBadgeRightFilled } from '@tabler/icons-react';
import { useParams } from 'react-router-dom';

import { hasPermission } from '@features/Auth/helpers';
import { useAuthStore } from '@features/Auth/store';
import EmployeeProfileHeader from '@features/Profile/EmployeeProfileHeader';
import { useProfileStore } from '@features/Profile/PersonalInformation/store';

import { profileIndentityRoutes } from '@routes/profile/profile.routes';

import SectionTitle from '@shared/components/common/SectionTitle';
import TabsTab from '@shared/components/ui/TabsTab';
import { useBreakpoint } from '@shared/hooks/useBreakpoint';

const fallback = (
    <Center h={200}>
        <Loader size="sm" />
    </Center>
);

const scrollerStyles = {
    root: {
        top: -5,
    },
    container: {
        paddingTop: 10,
    },
    control: {
        top: 10,
    },
};

type RequiredField = {
    column_name: string;
    data_key: string;
    isRequired: number | boolean | null;
};

const getRequiredFieldsForGroup = (requiredFieldGroups: any, tableName?: string): RequiredField[] => {
    if (!tableName || !requiredFieldGroups) {
        return [];
    }

    const allFields = Object.values(requiredFieldGroups).flatMap((group: any) => {
        if (Array.isArray(group)) {
            return group;
        }

        if (Array.isArray(group?.fields)) {
            return group.fields;
        }

        return [];
    });

    const result = allFields
        .filter((field: any) => field.table_name === tableName)
        .map((field: any) => ({
            column_name: field.column_name,
            data_key: field.data_key,
            isRequired: field.isRequired,
        }));

    return result;
};

const ProfilePage = () => {
    const { user } = useAuthStore();
    const { identifier } = useParams();

    const showFullTabs = useBreakpoint(1255);

    const form = useForm<any>({ initialValues: {} as any });
    const [showChangeRequest, setShowChangeRequest] = useDisclosure(false);

    const [activeTab, setActiveTab] = useState<string | null>('1');

    const fetchDetails = useProfileStore((s) => s.fetchDetails);
    const profileInfo = useProfileStore((s) => s.details?.my_profile_information?.[0]);
    const userDetails = useProfileStore((s) => s.details?.user_details?.[0]);

    useEffect(() => {
        fetchDetails()
            .then((bundle) => {
                const info = bundle?.my_profile_information?.[0];

                if (info) {
                    form.setValues({ ...info });
                }
            })
            .catch(() => undefined);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const pages = useMemo(
        () =>
            profileIndentityRoutes.map((route: any) => {
                return {
                    label: route.handle.label,
                    icon: route.handle.icon,
                    component: route.component,
                    key: route.approvalKey,
                    fallback,
                };
            }),
        []
    );

    // const activePage = useMemo(() => pages.find((_, index) => (index + 1).toString() === activeTab), [activeTab]);

    // if (!employee || loading) {
    //     return <EmployeeIdentitySkeleton />;
    // }

    const tabs = pages.map((page, index) => {
        const isFirst = index === 0;
        const isLast = index === pages.length - 1;

        return (
            <TabsTab label={page.label} isFirst={isFirst} isLast={isLast} key={index} value={(index + 1).toString()} />
        );
    });

    return (
        <Card padding="lg" radius={20} withBorder>
            <EmployeeProfileHeader employee={{ ...(user as any), ...(userDetails ?? {}), ...(profileInfo ?? {}) }} />

            <Tabs variant="pills" value={activeTab} onChange={setActiveTab}>
                {showFullTabs ? (
                    <Tabs.List grow bg="gray.1" className="rounded-lg">
                        {tabs}
                    </Tabs.List>
                ) : (
                    <Tabs.List bg="gray.1" className="rounded-lg">
                        <Scroller
                            startControlIcon={<IconArrowBadgeLeftFilled size={24} />}
                            endControlIcon={<IconArrowBadgeRightFilled size={24} />}
                        >
                            {tabs}
                        </Scroller>
                    </Tabs.List>
                )}

                {pages.map((page, index) => {
                    const tabValue = (index + 1).toString();
                    const Component = page.component;

                    return (
                        <Tabs.Panel key={index} value={tabValue} className="mt-5" keepMounted>
                            <Suspense fallback={page.fallback}>
                                <Card padding="lg" radius={20} withBorder className="space-y-6">
                                    <Component form={form} />
                                </Card>
                            </Suspense>
                        </Tabs.Panel>
                    );
                })}
            </Tabs>
        </Card>
    );
};

export default ProfilePage;
