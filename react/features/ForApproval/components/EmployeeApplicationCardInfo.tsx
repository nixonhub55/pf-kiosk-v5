import { Card, Group, TextInput } from '@mantine/core';
import { DatePickerInput } from '@mantine/dates';

import { useBreakpoint } from '@shared/hooks/useBreakpoint';

const EmployeeApplicationCardInfo = () => {
    return (
        <Card className="bg-blue-50/50!" padding="lg" radius={20} mb="lg" withBorder>
            <div className="space-y-3">
                <Group grow={useBreakpoint(715)}>
                    <TextInput label="Employee ID" placeholder="Your employee ID" className="w-full" readOnly />
                    <TextInput label="Employee Name" placeholder="Your name" className="w-full" readOnly />
                </Group>

                <Group grow={useBreakpoint(715)}>
                    <TextInput label="Cost Center" placeholder="Your cost center" className="w-full" readOnly />
                    <TextInput label="Department" placeholder="Your department" className="w-full" readOnly />
                </Group>

                <Group grow={useBreakpoint(625)}>
                    <TextInput label="Application No." placeholder="Application No." className="w-full" readOnly />
                    <DatePickerInput
                        label="Application Date"
                        placeholder="Application Date"
                        className="w-full"
                        readOnly
                    />
                </Group>
            </div>
        </Card>
    );
};

export default EmployeeApplicationCardInfo;
