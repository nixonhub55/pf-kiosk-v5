import { type Dispatch, type SetStateAction, useMemo } from 'react';

import { Badge, Group, Select, Text, ThemeIcon } from '@mantine/core';
import { IconCheck } from '@tabler/icons-react';

import { payrollPeriods as staticPayrollPeriods } from '@features/TimeKeeping/ScheduleTagging/data';
import type { PayrollPeriodInterface } from '@features/TimeKeeping/ScheduleTagging/types';

type PayrollPeriodSelectorProps = {
    label?: string;
    disabled?: boolean;
    selected: string | null;
    setSelected: Dispatch<SetStateAction<any | null>>;
    payrollPeriods?: PayrollPeriodInterface[];
    fetching?: boolean;
};

const PayrollPeriodSelector = ({
    label = 'Payroll Period',
    disabled,
    selected,
    setSelected,
    payrollPeriods,
    fetching,
}: PayrollPeriodSelectorProps) => {
    // * payrollPeriods can be injected from usePayPeriods hook or falls back to static data
    // const periods = payrollPeriods ?? staticPayrollPeriods;
    const periods = payrollPeriods ? payrollPeriods : [];

    const data = periods.map((item) => ({
        value: item.code,
        label: `${item?.Type} (${item?.From} - ${item?.To})`,
        ...item,
    }));

    const renderOption = ({ option, checked }: any) => {
        const item = periods.find((d) => d.code === option.value);

        return (
            <Group justify="space-between" w="100%">
                <Group gap="sm">
                    <div>
                        <Group gap="xs">
                            <Text size="sm">
                                {item?.Type} - ({item?.['Payroll Period Id']})
                            </Text>
                            {item?.locked === '1' ? <Badge size="xs">locked</Badge> : ''}
                        </Group>

                        <Text size="xs" c="dimmed">
                            {item?.From} - {item?.To}
                        </Text>
                    </div>
                </Group>

                {checked && (
                    <ThemeIcon size="sm" color="blue" variant="light">
                        <IconCheck size={14} />
                    </ThemeIcon>
                )}
            </Group>
        );
    };

    const selectedPayrollPeriod = useMemo(() => periods.find((p) => p.code === selected), [periods, selected]);

    return (
        <Select
            description={selectedPayrollPeriod?.locked === '1' ? 'The selected period is currently locked' : undefined}
            styles={{
                description: {
                    color: 'red',
                    fontWeight: 500,
                },
            }}
            label={label}
            placeholder="Select payroll period"
            searchable
            value={selected}
            onChange={(val) => {
                setSelected(val);
            }}
            data={data}
            renderOption={renderOption}
            clearable
            disabled={disabled}
            rightSection={fetching ? undefined : undefined} // reserved for spinner if needed
        />
    );
};

export default PayrollPeriodSelector;
