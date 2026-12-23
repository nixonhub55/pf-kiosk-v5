import { useState } from 'react';

import { Box, Select } from '@mantine/core';
import { IconTable } from '@tabler/icons-react';

import DashboardWidgetCard from '@features/Dashboard/components/widgets/DashboardWidgetCard';
import { useDashboardWidget } from '@features/Dashboard/hooks/useDashboardWidget';
import { getDtrViewService } from '@features/Dashboard/services/dashboard.service';
import type { DashboardDtrPeriod, DashboardDtrViewRow } from '@features/Dashboard/types';

import { PaginatedTable } from '@shared/components/common/PaginatedTable';

/** Column groups from the Blade Posted DTR table header. */
const COLUMN_GROUPS: { label: string; keys: [string, string][] }[] = [
    {
        label: 'Work Time',
        keys: [
            ['IN', 'timeIN'],
            ['OUT', 'timeOUT'],
        ],
    },
    {
        label: 'Reg Work',
        keys: [
            ['DAYS', 'reg_work_days'],
            ['HRS', 'reg_work_hrs'],
        ],
    },
    {
        label: 'Absences',
        keys: [
            ['(DAYS)', 'absent_days'],
            ['(HRS)', 'absent_hrs'],
        ],
    },
    {
        label: 'Compensatory Time-Off',
        keys: [
            ['(DAYS)', 'cto_days'],
            ['(HRS)', 'cto_hrs'],
        ],
    },
    {
        label: 'Leaves W/ Pay',
        keys: [
            ['(DAYS)', 'lwp_days'],
            ['(HRS)', 'lwp_hrs'],
        ],
    },
    {
        label: 'Leaves W/O Pay',
        keys: [
            ['(DAYS)', 'lwop_days'],
            ['(HRS)', 'lwop_hrs'],
        ],
    },
    {
        label: 'Reg OT',
        keys: [
            ['(8HRS)', 'reg_ot_hrs'],
            ['(ND)', 'reg_nd_ot_hrs'],
        ],
    },
    {
        label: 'Legal Holiday OT',
        keys: [
            ['(8HRS)', 'legal_ot_8hrs'],
            ['(>8HRS)', 'legal_ot_exceeds_8hrs'],
            ['(ND)', 'legal_nd_ot_hrs'],
        ],
    },
    {
        label: 'Legal Rest Day OT',
        keys: [
            ['(8HRS)', 'legal_rd_ot_8hrs'],
            ['(>8HRS)', 'legal_rd_ot_exceeds_8hrs'],
            ['(ND)', 'legal_rd_nd_ot_hrs'],
        ],
    },
    {
        label: 'Rest Day OT',
        keys: [
            ['(8HRS)', 'reg_rd_ot_8hrs'],
            ['(>8HRS)', 'reg_rd_ot_exceeds_8hrs'],
            ['(ND)', 'reg_rd_nd_ot_hrs'],
        ],
    },
    {
        label: 'Special Holiday OT',
        keys: [
            ['(8HRS)', 'spcl_ot_8hrs'],
            ['(>8HRS)', 'spcl_ot_exceeds_8hrs'],
            ['(ND)', 'spcl_nd_ot_hrs'],
        ],
    },
    {
        label: 'Special Holiday Rest Day OT',
        keys: [
            ['(8HRS)', 'spcl_rd_ot_8hrs'],
            ['(>8HRS)', 'spcl_rd_ot_exceeds_8hrs'],
            ['(ND)', 'spcl_rd_nd_ot_hrs'],
        ],
    },
];

const groupColumns = (groupIndex: number) =>
    COLUMN_GROUPS[groupIndex].keys.map(([label, key]) => ({
        key,
        label: `${COLUMN_GROUPS[groupIndex].label} ${label}`,
    }));

const COLUMNS = [
    { key: 'days_of_week', label: 'Days of the Week' },
    { key: 'shift', label: 'Shift' },
    { key: 'date', label: 'Date' },
    ...groupColumns(0), // Work Time
    { key: 'remarks', label: 'Remarks' },
    ...groupColumns(1), // Reg Work
    ...groupColumns(2), // Absences
    ...groupColumns(3), // Compensatory Time-Off
    ...groupColumns(4), // Leaves W/ Pay
    ...groupColumns(5), // Leaves W/O Pay
    { key: 'late_hrs', label: 'Lates (HRS)' },
    { key: 'undertime_hrs', label: 'UT (HRS)' },
    ...groupColumns(6), // Reg OT
    ...groupColumns(7), // Legal Holiday OT
    ...groupColumns(8), // Legal Rest Day OT
    ...groupColumns(9), // Rest Day OT
    ...groupColumns(10), // Special Holiday OT
    ...groupColumns(11), // Special Holiday Rest Day OT
].map((column) => ({ ...column, render: (row: DashboardDtrViewRow) => row[column.key] ?? '' }));

/** Posted DTR View Per Cut-Off (Blade: show_dtr_view / DtrViewCutoff). */
const DtrViewCard = () => {
    const [periodId, setPeriodId] = useState<string | null>(null);
    const [periods, setPeriods] = useState<DashboardDtrPeriod[]>([]);

    const { rows, visible, fetching, lastUpdated, refresh } = useDashboardWidget<DashboardDtrViewRow>(async () => {
        const data = await getDtrViewService(periodId ?? undefined);

        setPeriods(data.periods ?? []);

        if (!periodId && data.periodId) setPeriodId(data.periodId);

        return data;
    }, [periodId]);

    return (
        <DashboardWidgetCard
            id="widget-dtr-view"
            title="Posted DTR View Per Cut-Off"
            subtitle="Daily time record per payroll period"
            icon={IconTable}
            visible={visible}
            fetching={fetching}
            lastUpdated={lastUpdated}
            onRefresh={refresh}
            filters={
                <Select
                    size="xs"
                    aria-label="Payroll period date"
                    placeholder="Payroll period date"
                    w={210}
                    data={periods.map((period) => ({ value: period.value, label: period.label }))}
                    value={periodId}
                    onChange={setPeriodId}
                />
            }
        >
            <Box style={{ overflowX: 'auto' }}>
                <PaginatedTable<DashboardDtrViewRow>
                    data={rows}
                    loading={fetching}
                    rowKey={(row) => String(row.date)}
                    columns={COLUMNS}
                />
            </Box>
        </DashboardWidgetCard>
    );
};

export default DtrViewCard;
