import { useState } from 'react';

import { Group, Text } from '@mantine/core';
import { DateInput } from '@mantine/dates';
import { IconCash } from '@tabler/icons-react';
import dayjs from 'dayjs';

import DashboardWidgetCard from '@features/Dashboard/components/widgets/DashboardWidgetCard';
import { useDashboardWidget } from '@features/Dashboard/hooks/useDashboardWidget';
import { getLoanOverviewService } from '@features/Dashboard/services/dashboard.service';
import type { DashboardLoan } from '@features/Dashboard/types';

import { PaginatedTable } from '@shared/components/common/PaginatedTable';

const money = (value?: string) => {
    const amount = Number(value ?? 0);

    return Number.isFinite(amount)
        ? amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
        : (value ?? '');
};

/** Loan Overview (Blade: show_loans / employeeLoans). */
const LoanOverviewCard = () => {
    const [dateFrom, setDateFrom] = useState('');
    const [dateTo, setDateTo] = useState('');

    const { rows, visible, fetching, lastUpdated, refresh } = useDashboardWidget<DashboardLoan>(
        () => getLoanOverviewService(dateFrom, dateTo),
        [dateFrom, dateTo]
    );

    return (
        <DashboardWidgetCard
            id="widget-loan-overview"
            title="Loan Overview"
            subtitle="Your loan deductions"
            icon={IconCash}
            visible={visible}
            fetching={fetching}
            lastUpdated={lastUpdated}
            onRefresh={refresh}
            filters={
                <Group gap="xs" wrap="nowrap">
                    <Text size="xs" c="dimmed" style={{ whiteSpace: 'nowrap' }}>
                        Date Effective From:
                    </Text>
                    <DateInput
                        size="xs"
                        w={150}
                        valueFormat="YYYY-MM-DD"
                        placeholder="YYYY-MM-DD"
                        aria-label="Loan date from"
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
                        aria-label="Loan date to"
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
            <PaginatedTable<DashboardLoan>
                data={rows}
                loading={fetching}
                rowKey={(row) => `${row.deductionName}-${row.loanDate}`}
                columns={[
                    { key: 'index', label: '#', render: (_row, index) => index + 1 },
                    { key: 'deductionName', label: 'Loan Description' },
                    { key: 'loanDate', label: 'Loan Date' },
                    { key: 'loanAmount', label: 'Loan Amount', render: (row) => money(row.loanAmount) },
                    { key: 'interest', label: 'Interest', render: (row) => money(row.interest) },
                    { key: 'amount', label: 'Amortization', render: (row) => money(row.amount) },
                    { key: 'dateEffective', label: 'Date Effective' },
                    { key: 'dateEnd', label: 'Date End' },
                ]}
            />
        </DashboardWidgetCard>
    );
};

export default LoanOverviewCard;
