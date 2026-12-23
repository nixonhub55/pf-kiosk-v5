import { type Dispatch, type SetStateAction, useState } from 'react';

import { ActionIcon, Box, Button, Divider, Group, Popover, Select, Tooltip } from '@mantine/core';
import { DatePickerInput } from '@mantine/dates';
import { IconInfoCircle } from '@tabler/icons-react';
import toast from 'react-hot-toast';

import SectionTitle from '@shared/components/common/SectionTitle';
import ResponsiveTableTriggerFilter from '@shared/components/feature/ResponsiveTableTriggerFilter';
import { useBreakpoint } from '@shared/hooks/useBreakpoint';
import { useThemeStore } from '@shared/store/theme.store';

type ApplicationFilterProps = {
    filters: any;
    setFilters: Dispatch<SetStateAction<any>>;
    setTableData?: Dispatch<SetStateAction<any>>;
    // When provided, the status select binds to filters.status and
    // Apply Filter runs this callback instead of the legacy setTableData path.
    statusOptions?: { label: string; value: string }[];
    onApplyFilter?: () => void | Promise<void>;
};
const ApplicationFilter = ({ filters, setFilters, setTableData, statusOptions, onApplyFilter }: ApplicationFilterProps) => {
    const primaryColor = useThemeStore((s) => s.primaryColor);

    const [opened, setOpened] = useState(false);
    const [fetching, setFetching] = useState(false);

    const filterCounts = statusOptions
        ? [filters.dateFrom, filters.dateTo, filters.status].filter((value) => value !== '' && value !== null && value !== undefined)
              .length
        : 0;

    const handleGetList = async () => {
        try {
            setFetching(true);

            if (onApplyFilter) {
                await onApplyFilter();
                setOpened(false);
                return;
            }

            setTableData?.([]);
            setOpened(false);
            setFilters((prev: any) => ({
                ...prev,
                processAll: 'All batches',
            }));
        } catch (err: any) {
            const mode = err?.mode ?? 'read';
            toast.error(err.error || `Failed to ${mode} resources. Please try again.`);
        } finally {
            setFetching(false);
        }
    };

    return (
        <>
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
                        <ResponsiveTableTriggerFilter label="Application Filter" filterCounts={filterCounts} />
                    </Box>
                </Popover.Target>
                <Popover.Dropdown onMouseDown={(e) => e.stopPropagation()}>
                    <Box onClick={(e) => e.stopPropagation()} className="space-y-2">
                        <SectionTitle title="Application Filter" order={6} mb="xs" />
                        <Group grow>
                            <DatePickerInput
                                label="Date From"
                                placeholder="Select date"
                                valueFormat="YYYY-MM-DD"
                                value={filters.dateFrom}
                                onChange={(value) => setFilters((prev: any) => ({ ...prev, dateFrom: value as string }))}
                                clearable
                            />
                            <DatePickerInput
                                label="Date To"
                                placeholder="Select date"
                                valueFormat="YYYY-MM-DD"
                                value={filters.dateTo}
                                onChange={(value) => setFilters((prev: any) => ({ ...prev, dateTo: value as string }))}
                                clearable
                            />
                        </Group>

                        {statusOptions ? (
                            <Select
                                label="Application Status"
                                placeholder="Select status"
                                data={statusOptions}
                                value={filters.status ?? null}
                                onChange={(value) => setFilters((prev: any) => ({ ...prev, status: value }))}
                                clearable
                            />
                        ) : (
                            <Select
                                label="Application Status"
                                placeholder="Select status"
                                value={filters.payrollGroup === '' ? '1' : filters.payrollGroup}
                                clearable
                            />
                        )}
                    </Box>

                    <Divider my="lg" />

                    <Group justify="space-between">
                        <Tooltip
                            multiline
                            w={220}
                            withArrow
                            transitionProps={{ duration: 200 }}
                            label="Please indicate Date From, Date To, and Status you want to filter."
                        >
                            <ActionIcon variant="white" color={primaryColor}>
                                <IconInfoCircle size={18} />
                            </ActionIcon>
                        </Tooltip>

                        <Button onClick={handleGetList} size="xs" loading={fetching}>
                            Apply Filter
                        </Button>
                    </Group>
                </Popover.Dropdown>
            </Popover>
        </>
    );
};

export default ApplicationFilter;
