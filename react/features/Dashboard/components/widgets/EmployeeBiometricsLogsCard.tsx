import { useState } from 'react';

import { Group, Text } from '@mantine/core';
import { DateInput } from '@mantine/dates';
import { IconFingerprint } from '@tabler/icons-react';
import dayjs from 'dayjs';

import DashboardWidgetCard from '@features/Dashboard/components/widgets/DashboardWidgetCard';
import { useDashboardWidget } from '@features/Dashboard/hooks/useDashboardWidget';
import { getEmployeeBiometricsLogsService } from '@features/Dashboard/services/dashboard.service';
import type { DashboardEmployeeBiometricsLog } from '@features/Dashboard/types';

import { PaginatedTable } from '@shared/components/common/PaginatedTable';

/** Employee Biometrics Logs (Blade: show_emp_bio_logs / emp_bio_logs). */
const EmployeeBiometricsLogsCard = () => {
    const [dateFrom, setDateFrom] = useState('');
    const [dateTo, setDateTo] = useState('');

    const { rows, visible, fetching, lastUpdated, refresh } = useDashboardWidget<DashboardEmployeeBiometricsLog>(
        () => getEmployeeBiometricsLogsService(dateFrom, dateTo),
        [dateFrom, dateTo]
    );

    return (
        <DashboardWidgetCard
            id="widget-employee-biometrics-logs"
            title="Employee Biometrics Logs"
            subtitle="Team biometric time logs"
            icon={IconFingerprint}
            visible={visible}
            fetching={fetching}
            lastUpdated={lastUpdated}
            onRefresh={refresh}
            filters={
                <Group gap="xs" wrap="nowrap">
                    <Text size="xs" c="dimmed" style={{ whiteSpace: 'nowrap' }}>
                        Biometric Date From:
                    </Text>
                    <DateInput
                        size="xs"
                        w={150}
                        valueFormat="YYYY-MM-DD"
                        placeholder="YYYY-MM-DD"
                        aria-label="Biometric date from"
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
                        aria-label="Biometric date to"
                        value={dateTo || null}
                        onChange={(value) =>
                            setDateTo(
                                typeof value === 'string' ? value : value ? dayjs(value).format('YYYY-MM-DD') : ''
                            )
                        }
                    />
                </Group>
            }
        >
            <PaginatedTable<DashboardEmployeeBiometricsLog>
                data={rows}
                loading={fetching}
                rowKey={(row) => `${row.DATE}-${row.TIME}-${row.biometricsid}`}
                columns={[
                    { key: 'DATE', label: 'Date' },
                    { key: 'TIME', label: 'Time' },
                    { key: 'dtrtype', label: 'Type' },
                    { key: 'biometricsid', label: 'Biometrics ID' },
                    { key: 'firstName', label: 'Name' },
                    { key: 'machineid', label: 'Machine ID' },
                ]}
            />
        </DashboardWidgetCard>
    );
};

export default EmployeeBiometricsLogsCard;
