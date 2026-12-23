import { ActionIcon, Avatar, Box, CopyButton, Group, SimpleGrid, Text, Title } from '@mantine/core';
import {
    IconBuilding,
    IconBuildingBank,
    IconCalendar,
    IconCircleCheck,
    IconCopy,
    IconHash,
    IconMail,
    IconMapPin,
    IconUserCheck,
    IconWallet,
} from '@tabler/icons-react';

import type { AuthUserInterface } from '@features/Auth/types';

import DisplayFullName from '@shared/components/common/DisplayFullName';
import { useBreakpoint } from '@shared/hooks/useBreakpoint';
import { useThemeStore } from '@shared/store/theme.store';

// Employee data merged from the auth user and the profile details row
// (GET /api/profile/details). Only fields those sources actually
// provide are shown; anything else is omitted rather than faked.
type EmployeeProfileHeaderType = {
    employee: AuthUserInterface & Record<string, any>;
};

const EmployeeProfileHeader = ({ employee }: EmployeeProfileHeaderType) => {
    const primaryColor = useThemeStore((s) => s.primaryColor);
    const colorScheme = useThemeStore((s) => s.colorScheme);
    const isWide = useBreakpoint(1000);
    const isNarrow = useBreakpoint(550);

    const employeeId = employee?.identityId || employee?.username || employee?.userId;
    const email = employee?.emailAddress || employee?.userEmail;
    const initials =
        [employee?.firstName?.[0], employee?.lastName?.[0]].filter(Boolean).join('').toUpperCase() ||
        employee?.name?.trim()?.[0]?.toUpperCase() ||
        'U';

    const meta = [
        employee?.dateHired ? { label: 'Date Hired', value: employee.dateHired, icon: IconCalendar } : null,
        employee?.batchId ? { label: 'Payroll Group', value: employee.batchId, icon: IconBuildingBank } : null,
        employee?.paymentType ? { label: 'Payment Type', value: employee.paymentType, icon: IconWallet } : null,
        {
            label: 'Gender',
            value: employee?.gender,
            icon: IconUserCheck,
        },
    ].filter(Boolean) as { label: string; value: string; icon: any; color?: string }[];

    return (
        <Box className="space-y-2">
            <Group justify="space-between">
                <Group>
                    <Avatar visibleFrom="md" size={isWide ? 'xl' : 'lg'} color={primaryColor}>
                        {initials}
                    </Avatar>
                    <Box>
                        <Title order={isWide ? 1 : 2}>
                            {employee?.firstName || employee?.lastName ? (
                                <DisplayFullName person={employee} />
                            ) : (
                                employee?.name
                            )}
                        </Title>
                        {employeeId && (
                            <Group gap="xs">
                                <IconHash size={16} color="gray" />
                                <Text size="xs" c={colorScheme === 'dark' ? 'white' : 'dark'} fw={500}>
                                    {employeeId}
                                </Text>
                                <CopyButton value={String(employeeId)} timeout={2000}>
                                    {({ copied, copy }) => (
                                        <ActionIcon
                                            variant="white"
                                            c={copied ? 'teal' : primaryColor}
                                            size="sm"
                                            onClick={copy}
                                        >
                                            {copied ? <IconCircleCheck /> : <IconCopy />}
                                        </ActionIcon>
                                    )}
                                </CopyButton>
                            </Group>
                        )}
                    </Box>
                </Group>
                <SimpleGrid cols={meta.length} spacing={isNarrow ? 50 : 30}>
                    {meta.map((item) => (
                        <Box key={item.label}>
                            <Group gap={6}>
                                <item.icon size={16} color="gray" />
                                <Text size="xs" c="dimmed">
                                    {item.label}
                                </Text>
                            </Group>
                            <Text size="sm" fw={500} c={item.color ?? (colorScheme === 'dark' ? 'white' : 'dark')}>
                                {item.value}
                            </Text>
                        </Box>
                    ))}
                </SimpleGrid>
            </Group>

            {(email || employee?.address || employee?.departmentName) && (
                <Group gap={isNarrow ? 'md' : 'xs'} my="lg">
                    {email && (
                        <Group gap="xs" align="center">
                            <IconMail size={16} color="gray" />
                            <Text size="xs" c={colorScheme === 'dark' ? 'white' : 'dark'} fw={500} mb={0.2}>
                                {email}
                            </Text>
                        </Group>
                    )}
                    {employee?.address && (
                        <Group gap="xs" align="center">
                            <IconMapPin size={16} color="gray" />
                            <Text size="xs" c={colorScheme === 'dark' ? 'white' : 'dark'} fw={500}>
                                {employee.address}
                            </Text>
                        </Group>
                    )}
                    {employee?.departmentName && (
                        <Group gap="xs" align="center">
                            <IconBuilding size={16} color="gray" />
                            <Text size="xs" c={colorScheme === 'dark' ? 'white' : 'dark'} fw={500} mb={0.2}>
                                {employee.departmentName}
                            </Text>
                        </Group>
                    )}
                </Group>
            )}
        </Box>
    );
};

export default EmployeeProfileHeader;
