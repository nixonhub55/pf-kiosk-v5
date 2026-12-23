import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { Button, Group, Text, TextInput } from '@mantine/core';
import { IconFileSpreadsheet, IconSearch } from '@tabler/icons-react';
import toast from 'react-hot-toast';

import { PaginatedTable } from '@shared/components/common/PaginatedTable';
import TableRefreshControl from '@shared/components/common/TableRefreshControl';
import { useBreakpoint } from '@shared/hooks/useBreakpoint';

import { openReportLink } from '../hooks/openReportLink';
import { createThirteenthMonthReportLinkService, getThirteenthMonthPayslipService } from '../services';
import type { ThirteenthMonthPayslipRow } from '../types';
import ReportDateRangeFilter, { type ReportDateRange } from './ReportDateRangeFilter';
import ReportPasswordModal from './ReportPasswordModal';

const formatAmount = (value: string | number | undefined | null) => {
    const amount = Number(value ?? 0);

    return Number.isFinite(amount)
        ? amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
        : '0.00';
};

const ThirteenthMonthPayslipTable = () => {
    const isWide = useBreakpoint(785);

    const [search, setSearch] = useState('');
    const [filters, setFilters] = useState<ReportDateRange>({ dateFrom: '', dateTo: '' });
    const [rows, setRows] = useState<ThirteenthMonthPayslipRow[]>([]);
    const [fetching, setFetching] = useState(false);
    const [lastUpdated, setLastUpdated] = useState<number | null>(null);
    const [selected, setSelected] = useState<ThirteenthMonthPayslipRow | null>(null);

    const requestRef = useRef(0);

    const fetchRecords = useCallback(async (dateFrom: string, dateTo: string) => {
        const requestId = requestRef.current + 1;
        requestRef.current = requestId;

        setFetching(true);

        try {
            const data = await getThirteenthMonthPayslipService(dateFrom, dateTo);

            if (requestId === requestRef.current) {
                setRows(data.rows ?? []);
                setLastUpdated(Date.now());
            }
        } catch {
            toast.error('Failed to load 13th month payslip records.');
        } finally {
            if (requestId === requestRef.current) setFetching(false);
        }
    }, []);

    useEffect(() => {
        fetchRecords('', '');
    }, [fetchRecords]);

    const handleApplyFilter = () => fetchRecords(filters.dateFrom, filters.dateTo);

    const filteredData = useMemo(() => {
        if (!search) return rows;

        const term = search.toLowerCase();
        return rows.filter((row) =>
            [row.code, row.identityId, row.employeeName, row.payoutdate, row.net13thMonthPay].some((value) =>
                String(value ?? '').toLowerCase().includes(term)
            )
        );
    }, [search, rows]);

    const handleGenerate = async (password: string) => {
        if (!selected) return;

        await openReportLink(() =>
            createThirteenthMonthReportLinkService({ code: selected.code, password })
        );

        setSelected(null);
    };

    const columns = [
        { key: 'code', label: 'Code' },
        { key: 'identityId', label: 'Identity ID' },
        { key: 'employeeName', label: 'Employee Name' },
        { key: 'payoutdate', label: 'Payout Date' },
        {
            key: 'net13thMonthPay',
            label: 'Net 13th Month Pay',
            render: (row: ThirteenthMonthPayslipRow) => (
                <Text size="sm" ta="right" className="tabular-nums">
                    {formatAmount(row.net13thMonthPay)}
                </Text>
            ),
        },
        {
            key: 'actions',
            label: 'Actions',
            render: (row: ThirteenthMonthPayslipRow) => (
                <Button
                    variant="outline"
                    size="xs"
                    leftSection={<IconFileSpreadsheet size={16} />}
                    onClick={() => setSelected(row)}
                >
                    Generate
                </Button>
            ),
        },
    ];

    return (
        <>
            <Group justify="space-between" gap="xs" mb="lg">
                <Group wrap="nowrap" className={isWide ? 'w-auto' : 'w-full'}>
                    <TextInput
                        placeholder="Search 13th month payslip..."
                        leftSection={<IconSearch size={16} />}
                        value={search}
                        onChange={(event) => setSearch(event.currentTarget.value)}
                        className="flex-1"
                    />

                    <ReportDateRangeFilter
                        label="13th Month Filter"
                        title="13th Month Payslip Filter"
                        filters={filters}
                        setFilters={setFilters}
                        onApplyFilter={handleApplyFilter}
                        fromLabel="Payout Date From"
                        toLabel="Payout Date To"
                        tooltip="Please indicate the payout date range you want to view."
                    />
                </Group>

                <TableRefreshControl
                    lastUpdated={lastUpdated}
                    loading={fetching}
                    onRefresh={() => fetchRecords(filters.dateFrom, filters.dateTo)}
                />
            </Group>

            <PaginatedTable
                data={filteredData}
                columns={columns}
                loading={fetching}
                rowKey={(row) => String(row.code)}
            />

            <ReportPasswordModal
                opened={selected !== null}
                onClose={() => setSelected(null)}
                onSubmit={handleGenerate}
                recordLabel={
                    selected
                        ? `13th month payslip ${selected.code} (payout ${selected.payoutdate ?? ''})`
                        : undefined
                }
            />
        </>
    );
};

export default ThirteenthMonthPayslipTable;
