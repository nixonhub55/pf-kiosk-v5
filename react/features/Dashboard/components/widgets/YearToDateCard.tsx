import { useState } from 'react';

import { Box, Select, Table, Tabs, Text } from '@mantine/core';
import { IconCalendar } from '@tabler/icons-react';
import dayjs from 'dayjs';

import DashboardWidgetCard from '@features/Dashboard/components/widgets/DashboardWidgetCard';
import { useDashboardWidget } from '@features/Dashboard/hooks/useDashboardWidget';
import { getYearToDateService } from '@features/Dashboard/services/dashboard.service';
import type { DashboardYtdDetail, DashboardYtdSummary } from '@features/Dashboard/types';

const money = (value?: number | string | null) => {
    const amount = Number(value ?? 0);

    return Number.isFinite(amount)
        ? amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
        : '';
};

const DETAIL_COLUMNS: { key: keyof DashboardYtdDetail; label: string }[] = [
    { key: 'payrollPeriod', label: 'Pay Period' },
    { key: 'basicPay', label: 'Basic Pay' },
    { key: 'netBasicPay', label: 'Net Basic Pay' },
    { key: 'taxableEarnings', label: 'Taxable Earnings' },
    { key: 'nonTaxableEarnings', label: 'NonTaxable Earnings' },
    { key: 'grossPay', label: 'Gross Compensation' },
    { key: 'taxWitheld', label: 'Tax Withheld' },
    { key: 'sss', label: 'SSS' },
    { key: 'phic', label: 'PHIC' },
    { key: 'hdmf', label: 'HDMF' },
    { key: 'deductions', label: 'Deductions' },
    { key: 'netPay', label: 'Net Pay' },
    { key: 'source', label: 'Source' },
];

/** Maps a summary row onto the details columns for the TOTAL footer row. */
const SUMMARY_KEYS: Partial<Record<keyof DashboardYtdDetail, keyof DashboardYtdSummary>> = {
    basicPay: 'totalBasicPay',
    netBasicPay: 'totalNetBasicPay',
    taxableEarnings: 'totalTaxableEarnings',
    nonTaxableEarnings: 'totalNonTaxableEarnings',
    grossPay: 'totalGrossPay',
    taxWitheld: 'totalTaxWithheld',
    sss: 'totalSSS',
    phic: 'totalPHIC',
    hdmf: 'totalHDMF',
    deductions: 'totalDeduction',
    netPay: 'totalNetPay',
};

/** Year To Date (Blade: show_emp_ytd / emp_ytd with Details + Summary tabs). */
const YearToDateCard = () => {
    const [year, setYear] = useState<string | null>(null);
    const [years, setYears] = useState<string[]>([]);
    const [summary, setSummary] = useState<DashboardYtdSummary | null>(null);

    const { rows, visible, fetching, lastUpdated, refresh } = useDashboardWidget<DashboardYtdDetail>(async () => {
        const data = await getYearToDateService(year ?? undefined);

        // Some databases have no tax-year rows configured; fall back to the
        // current year so the select is never empty.
        const availableYears = data.years?.length ? data.years : [dayjs().format('YYYY')];

        setYears(availableYears);
        setSummary(data.summary ?? null);

        if (!year) setYear(data.year || availableYears[0]);

        return { visible: data.visible, rows: data.details ?? [] };
    }, [year]);

    return (
        <DashboardWidgetCard
            id="widget-year-to-date"
            title="Year To Date"
            subtitle="Year-to-date earnings and deductions"
            icon={IconCalendar}
            visible={visible}
            fetching={fetching}
            lastUpdated={lastUpdated}
            onRefresh={refresh}
            filters={
                <Select
                    size="xs"
                    aria-label="Select Year-Tax"
                    placeholder="Select Year-Tax"
                    w={140}
                    data={years}
                    value={year}
                    onChange={setYear}
                />
            }
        >
            <Tabs defaultValue="details">
                <Tabs.List>
                    <Tabs.Tab value="details">Details</Tabs.Tab>
                    <Tabs.Tab value="summary">Summary</Tabs.Tab>
                </Tabs.List>

                <Tabs.Panel value="details" pt="sm">
                    <Box style={{ overflowX: 'auto' }}>
                        <Table striped withTableBorder withColumnBorders miw={900}>
                            <Table.Thead>
                                <Table.Tr>
                                    {DETAIL_COLUMNS.map((column) => (
                                        <Table.Th key={column.key}>{column.label}</Table.Th>
                                    ))}
                                </Table.Tr>
                            </Table.Thead>

                            <Table.Tbody>
                                {rows.map((row, index) => (
                                    <Table.Tr key={`${row.payrollPeriod}-${index}`}>
                                        {DETAIL_COLUMNS.map((column) => (
                                            <Table.Td
                                                key={column.key}
                                                ta={
                                                    column.key === 'payrollPeriod' || column.key === 'source'
                                                        ? undefined
                                                        : 'right'
                                                }
                                            >
                                                {column.key === 'payrollPeriod' || column.key === 'source'
                                                    ? String(row[column.key] ?? '')
                                                    : money(row[column.key] as number)}
                                            </Table.Td>
                                        ))}
                                    </Table.Tr>
                                ))}

                                {summary && (
                                    <Table.Tr>
                                        {DETAIL_COLUMNS.map((column) => {
                                            if (column.key === 'payrollPeriod')
                                                return (
                                                    <Table.Td key={column.key}>
                                                        <Text fw={700}>TOTAL</Text>
                                                    </Table.Td>
                                                );

                                            const summaryKey = SUMMARY_KEYS[column.key];

                                            return (
                                                <Table.Td key={column.key} ta="right">
                                                    <Text fw={700}>{summaryKey ? money(summary[summaryKey]) : ''}</Text>
                                                </Table.Td>
                                            );
                                        })}
                                    </Table.Tr>
                                )}
                            </Table.Tbody>
                        </Table>
                    </Box>

                    {rows.length === 0 && !fetching && (
                        <Text size="sm" c="dimmed" ta="center" py="md">
                            No year-to-date records found.
                        </Text>
                    )}
                </Tabs.Panel>

                <Tabs.Panel value="summary" pt="sm">
                    <Box style={{ overflowX: 'auto' }}>
                        <Table striped withTableBorder withColumnBorders miw={900}>
                            <Table.Thead>
                                <Table.Tr>
                                    <Table.Th>YTD Basic Pay</Table.Th>
                                    <Table.Th>YTD Net Basic Pay</Table.Th>
                                    <Table.Th>YTD Taxable Earnings</Table.Th>
                                    <Table.Th>YTD NonTaxable Earnings</Table.Th>
                                    <Table.Th>YTD Gross Compensation</Table.Th>
                                    <Table.Th>YTD Tax Withheld</Table.Th>
                                    <Table.Th>YTD Statutory</Table.Th>
                                    <Table.Th>YTD Deductions</Table.Th>
                                    <Table.Th>YTD Net Pay</Table.Th>
                                </Table.Tr>
                            </Table.Thead>

                            <Table.Tbody>
                                {summary ? (
                                    <Table.Tr>
                                        <Table.Td ta="right">{money(summary.totalBasicPay)}</Table.Td>
                                        <Table.Td ta="right">{money(summary.totalNetBasicPay)}</Table.Td>
                                        <Table.Td ta="right">{money(summary.totalTaxableEarnings)}</Table.Td>
                                        <Table.Td ta="right">{money(summary.totalNonTaxableEarnings)}</Table.Td>
                                        <Table.Td ta="right">{money(summary.totalGrossPay)}</Table.Td>
                                        <Table.Td ta="right">{money(summary.totalTaxWithheld)}</Table.Td>
                                        <Table.Td ta="right">{money(summary.totalStatutory)}</Table.Td>
                                        <Table.Td ta="right">{money(summary.totalDeduction)}</Table.Td>
                                        <Table.Td ta="right">{money(summary.totalNetPay)}</Table.Td>
                                    </Table.Tr>
                                ) : (
                                    <Table.Tr>
                                        <Table.Td colSpan={9} ta="center" c="dimmed">
                                            No year-to-date summary found.
                                        </Table.Td>
                                    </Table.Tr>
                                )}
                            </Table.Tbody>
                        </Table>
                    </Box>
                </Tabs.Panel>
            </Tabs>
        </DashboardWidgetCard>
    );
};

export default YearToDateCard;
