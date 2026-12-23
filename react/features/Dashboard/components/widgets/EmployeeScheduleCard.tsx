import { useState } from 'react';

import { Button, Group, Text } from '@mantine/core';
import { DateInput } from '@mantine/dates';
import { IconCalendar } from '@tabler/icons-react';
import dayjs from 'dayjs';

import DashboardWidgetCard from '@features/Dashboard/components/widgets/DashboardWidgetCard';
import { useDashboardWidget } from '@features/Dashboard/hooks/useDashboardWidget';
import { getEmployeeScheduleService } from '@features/Dashboard/services/dashboard.service';
import type { DashboardEmployeeSchedule } from '@features/Dashboard/types';

import { PaginatedTable } from '@shared/components/common/PaginatedTable';

/** Employee Schedule (Blade: empSchedule / empSched). */
const EmployeeScheduleCard = () => {
    const [dateFrom, setDateFrom] = useState(dayjs().startOf('month').format('YYYY-MM-DD'));
    const [dateTo, setDateTo] = useState(dayjs().format('YYYY-MM-DD'));
    const [applied, setApplied] = useState({ dateFrom, dateTo });

    const { rows, visible, fetching, lastUpdated, refresh } = useDashboardWidget<DashboardEmployeeSchedule>(
        () => getEmployeeScheduleService(applied.dateFrom, applied.dateTo),
        [applied.dateFrom, applied.dateTo]
    );

    return (
        <DashboardWidgetCard
            id="widget-employee-schedule"
            title="Employee Schedule"
            subtitle="Team schedules for the selected range"
            icon={IconCalendar}
            visible={visible}
            fetching={fetching}
            lastUpdated={lastUpdated}
            onRefresh={refresh}
            filters={
                <Group gap="xs" wrap="nowrap">
                    <Text size="xs" c="dimmed">
                        Start From:
                    </Text>
                    <DateInput
                        size="xs"
                        w={150}
                        valueFormat="YYYY-MM-DD"
                        placeholder="YYYY-MM-DD"
                        aria-label="Schedule start date"
                        value={dateFrom || null}
                        onChange={(value) =>
                            setDateFrom(
                                typeof value === 'string' ? value : value ? dayjs(value).format('YYYY-MM-DD') : ''
                            )
                        }
                    />
                    <Text size="xs" c="dimmed">
                        To:
                    </Text>
                    <DateInput
                        size="xs"
                        w={150}
                        valueFormat="YYYY-MM-DD"
                        placeholder="YYYY-MM-DD"
                        aria-label="Schedule end date"
                        value={dateTo || null}
                        onChange={(value) =>
                            setDateTo(
                                typeof value === 'string' ? value : value ? dayjs(value).format('YYYY-MM-DD') : ''
                            )
                        }
                    />
                    <Button size="xs" onClick={() => setApplied({ dateFrom, dateTo })}>
                        Filter
                    </Button>
                </Group>
            }
        >
            <PaginatedTable<DashboardEmployeeSchedule>
                data={rows}
                loading={fetching}
                rowKey={(row) => `${row.employeeId}-${row.day}`}
                columns={[
                    { key: 'employeeId', label: 'Identity ID' },
                    { key: 'employeeName', label: 'Name' },
                    { key: 'day', label: 'Day', render: (row) => dayjs(row.day).format('dddd') },
                    { key: 'date', label: 'Date', render: (row) => row.day },
                    { key: 'scheduleName', label: 'Schedule Name', render: (row) => row.scheduleName ?? '' },
                ]}
            />
        </DashboardWidgetCard>
    );
};

export default EmployeeScheduleCard;
