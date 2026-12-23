import { useEffect, useMemo, useState } from 'react';

import { Card, Divider, Group, Loader, Select, Stack, Tabs, Text } from '@mantine/core';
import toast from 'react-hot-toast';

import EmploymentInformationForm from '@features/Profile/EmploymentInformation/components/EmploymentInformationForm';
import { getProfileYtdService } from '@features/Profile/PersonalInformation/services';
import { useProfileStore } from '@features/Profile/PersonalInformation/store';

import { PaginatedTable } from '@shared/components/common/PaginatedTable';
import SectionTitle from '@shared/components/common/SectionTitle';
import TabsTab from '@shared/components/ui/TabsTab';

const SKIP_KEYS = new Set(['code', 'identityId', 'lineId', 'resourceId']);

const EMPTY_ROWS: Record<string, any>[] = [];

const useDynamicColumns = (rows: Record<string, any>[]) =>
    useMemo(() => {
        const keys = new Set<string>();

        rows.forEach((row) => Object.keys(row).forEach((key) => keys.add(key)));

        return [...keys]
            .filter((key) => !SKIP_KEYS.has(key))
            .filter((key) => rows.some((row) => row[key] != null && row[key] !== ''))
            .map((key) => ({
                key,
                label: key,
                render: (row: Record<string, any>) => String(row[key] ?? '—'),
            }));
    }, [rows]);

const SectionTable = ({ title, rows, order = 5 }: { title?: string; rows: Record<string, any>[]; order?: 4 | 5 }) => {
    const columns = useDynamicColumns(rows);

    return (
        <div className="space-y-3">
            {title && <SectionTitle title={title} order={order} />}
            {rows.length === 0 ? (
                <Text size="sm" c="dimmed">
                    No records.
                </Text>
            ) : (
                <PaginatedTable data={rows} columns={columns} />
            )}
        </div>
    );
};

const DynamicTable = ({ title, rows }: { title: string; rows: Record<string, any>[] }) => (
    <Card padding="lg" radius={20} withBorder>
        <SectionTable title={title} rows={rows} order={4} />
    </Card>
);

type TaxYearRow = { taxYear?: string | number; [key: string]: any };

/**
 * Year-to-date section (mirrors Blade's emp_ytd partial): pick a tax
 * year, then details + summary load for that year.
 */
const YtdSection = ({ years }: { years: TaxYearRow[] }) => {
    const yearOptions = useMemo(
        () => years.map((y) => ({ value: String(y.taxYear ?? ''), label: String(y.taxYear ?? '') })),
        [years]
    );
    const [year, setYear] = useState<string | null>(null);
    const [details, setDetails] = useState<Record<string, any>[]>([]);
    const [summary, setSummary] = useState<Record<string, any>[]>([]);
    const [loading, setLoading] = useState(false);
    const [activeTab, setActiveTab] = useState<string | null>('details');

    useEffect(() => {
        if (!year) return;

        setLoading(true);
        getProfileYtdService(year)
            .then((data) => {
                setDetails(data.details?.rows ?? []);
                setSummary(data.summary?.rows ?? []);
            })
            .catch(() => toast.error('Failed to load YTD payroll.'))
            .finally(() => setLoading(false));
    }, [year]);

    return (
        <Card padding="lg" radius={20} withBorder>
            <Group justify="space-between" align="center" wrap="nowrap" gap="md">
                <SectionTitle title="Year To Date" order={5} mb="0" />
                <Select
                    placeholder={years.length ? 'Select tax year' : 'No tax years available'}
                    data={yearOptions}
                    value={year}
                    onChange={setYear}
                    searchable
                    disabled={loading || years.length === 0}
                    w={260}
                />
            </Group>
            <Divider my="md" />

            {year && (
                <Tabs variant="pills" value={activeTab} onChange={setActiveTab} mt="lg">
                    <Tabs.List grow justify="space-between" bg="gray.1" className="rounded-lg mb-3">
                        <TabsTab label="Details" value="details" isFirst leftSection={null} />
                        <TabsTab label="Summary" value="summary" isLast leftSection={null} />
                    </Tabs.List>

                    <Tabs.Panel value="details" keepMounted>
                        <SectionTable rows={details} />
                    </Tabs.Panel>
                    <Tabs.Panel value="summary" keepMounted>
                        <SectionTable rows={summary} />
                    </Tabs.Panel>
                </Tabs>
            )}
        </Card>
    );
};

/**
 * Read-only payroll bundle from GET /api/profile/payroll, matching
 * Blade's my_profile_payroll sections. Columns are derived from the
 * returned rows so SP shape changes do not need UI changes.
 */
const PayrollTabForm = () => {
    const payroll = useProfileStore((s) => s.payroll);
    const fetching = useProfileStore((s) => s.fetchingPayroll);
    const payrollFetched = useProfileStore((s) => s.payrollFetched);
    const fetchPayroll = useProfileStore((s) => s.fetchPayroll);

    useEffect(() => {
        if (payrollFetched) return;
        fetchPayroll().catch(() => toast.error('Failed to load payroll information.'));
    }, [payrollFetched, fetchPayroll]);

    if (fetching && !payroll) {
        return (
            <Group justify="center" py="xl">
                <Loader size="sm" />
            </Group>
        );
    }

    return (
        <Stack gap="lg">
            <SectionTitle title="Payroll Information" subtitle="View your payroll information" mb="0" />
            <Divider />
            <EmploymentInformationForm
                previous={payroll?.my_profile_payroll_previous?.[0]}
                current={payroll?.my_profile_payroll?.[0]}
            />
            <Divider />
            <DynamicTable title="Accountability" rows={payroll?.my_profile_payroll_accoutability ?? EMPTY_ROWS} />
            <Divider />
            <DynamicTable title="Loans" rows={payroll?.my_profile_payroll_loan ?? EMPTY_ROWS} />
            <Divider />
            <DynamicTable title="Leave Balances" rows={payroll?.my_profile_payroll_leave ?? EMPTY_ROWS} />
            <Divider />
            <YtdSection years={payroll?.emp_ytd_tax_years?.rows ?? EMPTY_ROWS} />
        </Stack>
    );
};

export default PayrollTabForm;
