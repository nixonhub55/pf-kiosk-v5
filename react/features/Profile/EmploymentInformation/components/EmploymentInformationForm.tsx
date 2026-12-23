import { Card, Group, TextInput, Title } from '@mantine/core';

import { useBreakpoint } from '@shared/hooks/useBreakpoint';

type EmploymentInfoRow = Record<string, any> | undefined;

const RATE_TYPE_LABELS: Record<string, string> = {
    M: 'Monthly',
    SM: 'Semi-Monthly',
    W: 'Weekly',
};

const rateTypeLabel = (rateType: any) => RATE_TYPE_LABELS[String(rateType ?? '')] ?? 'N/A';

const InfoCard = ({
    title,
    row,
    showRate,
    className,
    wide,
    medium,
}: {
    title: string;
    row: EmploymentInfoRow;
    showRate: boolean;
    className: string;
    wide: boolean;
    medium: boolean;
}) => (
    <Card className={className} padding="lg" radius={20} withBorder>
        <Title order={6} mb="md">
            {title}
        </Title>
        <div className="space-y-3">
            <Group grow={wide}>
                <TextInput
                    label="Department"
                    readOnly
                    disabled
                    value={row?.DepartmentName ?? 'N/A'}
                    className="w-full"
                />
                <TextInput label="Division" readOnly disabled value={row?.DivisionName ?? 'N/A'} className="w-full" />
            </Group>

            <Group grow={wide}>
                <TextInput label="Position" readOnly disabled value={row?.PositionName ?? 'N/A'} className="w-full" />
                <TextInput
                    label="Employment Status"
                    readOnly
                    disabled
                    value={row?.LaborName ?? 'N/A'}
                    className="w-full"
                />
            </Group>

            <Group grow={medium}>
                {showRate && <TextInput label="Rate" readOnly disabled value={row?.rate ?? 'N/A'} className="w-full" />}
                <TextInput
                    label="Rate Type"
                    readOnly
                    disabled
                    value={rateTypeLabel(row?.rateType)}
                    className="w-full"
                />
            </Group>

            <Group grow={medium}>
                <TextInput label="From" readOnly disabled value={row?.dateEffective ?? 'N/A'} className="w-full" />
                <TextInput label="To" readOnly disabled value={row?.dateEnd ?? 'N/A'} className="w-full" />
            </Group>
        </div>
    </Card>
);

/**
 * Employment Information (mirrors Blade my_profile_payroll): previous
 * info (red card) and current info (green card) side by side, read-only.
 */
const EmploymentInformationForm = ({
    previous,
    current,
}: {
    previous?: EmploymentInfoRow;
    current?: EmploymentInfoRow;
}) => {
    const isWide = useBreakpoint(715);
    const isMedium = useBreakpoint(625);

    return (
        <>
            <Group grow align="flex-start">
                <InfoCard
                    title="PREVIOUS INFO"
                    row={previous}
                    showRate
                    className="bg-red-50/50!"
                    wide={isWide}
                    medium={isMedium}
                />
                <InfoCard
                    title="CURRENT INFO"
                    row={current}
                    showRate={false}
                    className="bg-green-50/50!"
                    wide={isWide}
                    medium={isMedium}
                />
            </Group>
        </>
    );
};

export default EmploymentInformationForm;
