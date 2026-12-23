import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { Button, Group, TextInput } from '@mantine/core';
import { IconFileSpreadsheet, IconSearch } from '@tabler/icons-react';
import toast from 'react-hot-toast';

import { PaginatedTable } from '@shared/components/common/PaginatedTable';
import TableRefreshControl from '@shared/components/common/TableRefreshControl';
import { useBreakpoint } from '@shared/hooks/useBreakpoint';

import { openReportLink } from '../hooks/openReportLink';
import { createPayslipReportLinkService, getPayslipRecordsService } from '../services';
import type { PayslipRecordRow } from '../types';
import ReportDateRangeFilter, { type ReportDateRange } from './ReportDateRangeFilter';
import ReportPasswordModal from './ReportPasswordModal';

const PayslipRecordTable = () => {
    const isWide = useBreakpoint(785);

    const [search, setSearch] = useState('');
    const [filters, setFilters] = useState<ReportDateRange>({ dateFrom: '', dateTo: '' });
    const [rows, setRows] = useState<PayslipRecordRow[]>([]);
    const [fetching, setFetching] = useState(false);
    const [lastUpdated, setLastUpdated] = useState<number | null>(null);
    const [selected, setSelected] = useState<PayslipRecordRow | null>(null);

    const requestRef = useRef(0);

    const fetchRecords = useCallback(async (dateFrom: string, dateTo: string) => {
        const requestId = requestRef.current + 1;
        requestRef.current = requestId;

        setFetching(true);

        try {
            const data = await getPayslipRecordsService(dateFrom, dateTo);

            if (requestId === requestRef.current) {
                setRows(data.rows ?? []);
                setLastUpdated(Date.now());
            }
        } catch {
            toast.error('Failed to load payslip records.');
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
            [row.code, row.payrollPeriod, row.payrollPeriodFrom, row.payrollPeriodTo, row.payrollPeriodPayDate].some(
                (value) => String(value ?? '').toLowerCase().includes(term)
            )
        );
    }, [search, rows]);

    const handleGenerate = async (password: string) => {
        if (!selected) return;

        await openReportLink(() =>
            createPayslipReportLinkService({ code: selected.code, password })
        );

        setSelected(null);
    };

    const columns = [
        { key: 'code', label: 'Code' },
        { key: 'payrollPeriodFrom', label: 'From' },
        { key: 'payrollPeriodTo', label: 'To' },
        { key: 'payrollPeriodPayDate', label: 'Payroll Date' },
        {
            key: 'actions',
            label: 'Actions',
            render: (row: PayslipRecordRow) => (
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
                        placeholder="Search payslip record..."
                        leftSection={<IconSearch size={16} />}
                        value={search}
                        onChange={(event) => setSearch(event.currentTarget.value)}
                        className="flex-1"
                    />

                    <ReportDateRangeFilter
                        label="Payslip Filter"
                        title="Payslip Filter"
                        filters={filters}
                        setFilters={setFilters}
                        onApplyFilter={handleApplyFilter}
                        tooltip="Please indicate the payroll period date range you want to view."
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
                        ? `Payslip ${selected.code} (${selected.payrollPeriodFrom ?? ''} to ${selected.payrollPeriodTo ?? ''})`
                        : undefined
                }
            />
        </>
    );
};

export default PayslipRecordTable;
