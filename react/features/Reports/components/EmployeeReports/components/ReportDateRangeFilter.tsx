import { type Dispatch, type SetStateAction, useState } from 'react';

import { ActionIcon, Box, Button, Divider, Group, Popover, Tooltip } from '@mantine/core';
import { DatePickerInput } from '@mantine/dates';
import { IconInfoCircle } from '@tabler/icons-react';

import SectionTitle from '@shared/components/common/SectionTitle';
import ResponsiveTableTriggerFilter from '@shared/components/feature/ResponsiveTableTriggerFilter';
import { useBreakpoint } from '@shared/hooks/useBreakpoint';
import { useThemeStore } from '@shared/store/theme.store';

export type ReportDateRange = {
    dateFrom: string;
    dateTo: string;
};

type ReportDateRangeFilterProps = {
    label: string;
    title: string;
    filters: ReportDateRange;
    setFilters: Dispatch<SetStateAction<ReportDateRange>>;
    onApplyFilter: () => void | Promise<void>;
    fromLabel?: string;
    toLabel?: string;
    tooltip?: string;
};

/**
 * Click-to-open date range filter used by the employee report pages. Mirrors
 * the application filter pattern: the inputs edit a draft, and Apply Filter
 * is what triggers the report fetch.
 */
const ReportDateRangeFilter = ({
    label,
    title,
    filters,
    setFilters,
    onApplyFilter,
    fromLabel = 'Date From',
    toLabel = 'Date To',
    tooltip = 'Please indicate the date range you want to filter.',
}: ReportDateRangeFilterProps) => {
    const primaryColor = useThemeStore((s) => s.primaryColor);

    const [opened, setOpened] = useState(false);
    const [fetching, setFetching] = useState(false);

    const filterCounts = [filters.dateFrom, filters.dateTo].filter(Boolean).length;

    const handleApply = async () => {
        try {
            setFetching(true);
            await onApplyFilter();
            setOpened(false);
        } finally {
            setFetching(false);
        }
    };

    return (
        <Popover
            opened={opened}
            onChange={setOpened}
            position="bottom-start"
            closeOnClickOutside
            closeOnEscape
            width={useBreakpoint(550) ? 400 : '97%'}
            shadow="md"
        >
            <Popover.Target>
                <Box onClick={() => setOpened((o) => !o)}>
                    <ResponsiveTableTriggerFilter label={label} filterCounts={filterCounts} />
                </Box>
            </Popover.Target>
            <Popover.Dropdown onMouseDown={(event) => event.stopPropagation()}>
                <Box onClick={(event) => event.stopPropagation()} className="space-y-2">
                    <SectionTitle title={title} order={6} mb="xs" />
                    <Group grow>
                        <DatePickerInput
                            label={fromLabel}
                            placeholder="Select date"
                            valueFormat="YYYY-MM-DD"
                            value={filters.dateFrom || null}
                            onChange={(value) => setFilters((prev) => ({ ...prev, dateFrom: value ?? '' }))}
                            clearable
                        />
                        <DatePickerInput
                            label={toLabel}
                            placeholder="Select date"
                            valueFormat="YYYY-MM-DD"
                            value={filters.dateTo || null}
                            onChange={(value) => setFilters((prev) => ({ ...prev, dateTo: value ?? '' }))}
                            clearable
                        />
                    </Group>
                </Box>

                <Divider my="lg" />

                <Group justify="space-between">
                    <Tooltip
                        multiline
                        w={220}
                        withArrow
                        transitionProps={{ duration: 200 }}
                        label={tooltip}
                    >
                        <ActionIcon variant="white" color={primaryColor}>
                            <IconInfoCircle size={18} />
                        </ActionIcon>
                    </Tooltip>

                    <Button onClick={handleApply} size="xs" loading={fetching}>
                        Apply Filter
                    </Button>
                </Group>
            </Popover.Dropdown>
        </Popover>
    );
};

export default ReportDateRangeFilter;
