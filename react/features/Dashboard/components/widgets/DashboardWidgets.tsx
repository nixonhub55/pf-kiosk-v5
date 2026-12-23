import { useEffect, useState } from 'react';

import { Card, Skeleton, Stack, Tabs } from '@mantine/core';

import BiometricsDataCard from '@features/Dashboard/components/widgets/BiometricsDataCard';
import DtrViewCard from '@features/Dashboard/components/widgets/DtrViewCard';
import EmployeeBiometricsLogsCard from '@features/Dashboard/components/widgets/EmployeeBiometricsLogsCard';
import EmployeeScheduleCard from '@features/Dashboard/components/widgets/EmployeeScheduleCard';
import LeaveBalancesCard from '@features/Dashboard/components/widgets/LeaveBalancesCard';
import LoanOverviewCard from '@features/Dashboard/components/widgets/LoanOverviewCard';
import YearToDateCard from '@features/Dashboard/components/widgets/YearToDateCard';
import { getDashboardWidgetsVisibilityService } from '@features/Dashboard/services/dashboard.service';

const WIDGET_TABS = [
    { key: 'loanOverview', label: 'Loan Overview', component: LoanOverviewCard },
    { key: 'dtrView', label: 'DTR View', component: DtrViewCard },
    { key: 'biometricsData', label: 'Biometrics Data', component: BiometricsDataCard },
    { key: 'leaveBalances', label: 'Leave Balances', component: LeaveBalancesCard },
    { key: 'employeeBiometricsLogs', label: 'Employee Biometrics Logs', component: EmployeeBiometricsLogsCard },
    { key: 'employeeSchedule', label: 'Employee Schedule', component: EmployeeScheduleCard },
    { key: 'yearToDate', label: 'Year To Date', component: YearToDateCard },
];

/**
 * The remaining Blade dash_cust widgets as full-width pill tabs (one widget
 * at a time, like the settings screens). Only widgets enabled in the
 * employee's dashboard customization get a tab; panels stay mounted so
 * switching tabs neither refetches nor loses filter state.
 */
const DashboardWidgets = () => {
    const [visibility, setVisibility] = useState<Record<string, boolean> | null>(null);

    useEffect(() => {
        getDashboardWidgetsVisibilityService()
            .then(setVisibility)
            .catch(() => setVisibility({}));
    }, []);

    if (visibility === null) {
        return (
            <Card withBorder radius="md" padding="lg" aria-label="Loading dashboard widgets">
                <Stack gap="md">
                    <Skeleton height={40} />
                    <Skeleton height={22} width="35%" />
                    <Skeleton height={180} />
                </Stack>
            </Card>
        );
    }

    const visibleTabs = WIDGET_TABS.filter((tab) => visibility[tab.key]);

    if (visibleTabs.length === 0) return null;

    return (
        <Card withBorder radius="md" padding="lg">
            <Tabs variant="pills" defaultValue={visibleTabs[0].key}>
                <Tabs.List
                    grow
                    mb="md"
                    style={{
                        backgroundColor: 'var(--mantine-color-gray-1)',
                        borderRadius: 'var(--mantine-radius-md)',
                        padding: 4,
                    }}
                >
                    {visibleTabs.map((tab) => (
                        <Tabs.Tab key={tab.key} value={tab.key} fz="sm" fw={600}>
                            {tab.label}
                        </Tabs.Tab>
                    ))}
                </Tabs.List>

                {visibleTabs.map((tab) => {
                    const WidgetComponent = tab.component;

                    return (
                        <Tabs.Panel key={tab.key} value={tab.key} keepMounted>
                            <WidgetComponent />
                        </Tabs.Panel>
                    );
                })}
            </Tabs>
        </Card>
    );
};

export default DashboardWidgets;
