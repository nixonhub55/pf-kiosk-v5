import { useState } from 'react';

import { ActionIcon, Box, Button, Divider, Group, Popover, Stack, Switch, Text } from '@mantine/core';
import { IconMoon, IconPalette, IconSun } from '@tabler/icons-react';
import toast from 'react-hot-toast';

import { THEME_COLORS, TOAST_POSITIONS } from '@common/constants';

import { useBreakpoint } from '@shared/hooks/useBreakpoint';
import { useThemeStore } from '@shared/store/theme.store';

const AppearancePicker = () => {
    const [opened, setOpened] = useState(false);

    const primaryColor = useThemeStore((s) => s.primaryColor);
    const setPrimaryColor = useThemeStore((s) => s.setPrimaryColor);

    const toastPosition = useThemeStore((s) => s.toastPosition);
    const setToastPosition = useThemeStore((s) => s.setToastPosition);

    const colorScheme = useThemeStore((s) => s.colorScheme);
    const toggleColorScheme = useThemeStore((s) => s.toggleColorScheme);

    return (
        <Popover
            width={useBreakpoint(550) ? 422 : '97%'}
            opened={opened}
            onChange={setOpened}
            position="bottom-end"
            shadow="md"
        >
            <Popover.Target>
                {useBreakpoint(900) ? (
                    <Button
                        size="xs"
                        variant="white"
                        c={primaryColor}
                        onClick={() => setOpened((o) => !o)}
                        leftSection={<IconPalette />}
                    >
                        Appearance
                    </Button>
                ) : (
                    <ActionIcon onClick={() => setOpened((o) => !o)} variant="light">
                        <IconPalette size={18} />
                    </ActionIcon>
                )}
            </Popover.Target>

            <Popover.Dropdown>
                <Text size="sm" c="dimmed" fw={700} className="tracking-widest" mb="xs">
                    TWEAKS
                </Text>
                <Group justify="space-between" align="center">
                    <Text c="dimmed" size="xs" fw={700}>
                        Dark mode
                    </Text>
                    <Switch
                        checked={colorScheme === 'dark'}
                        onChange={toggleColorScheme}
                        onLabel={<IconMoon size={16} color="var(--mantine-color-yellow-4)" />}
                        offLabel={<IconSun size={16} color="var(--mantine-color-yellow-6)" />}
                    />
                </Group>
                <Divider my="sm" />

                <Box mb="sm">
                    <Text size="xs" c="dimmed" fw={700} className="tracking-widest" mb="md">
                        THEME
                    </Text>
                    <Group gap="xs">
                        {THEME_COLORS.map((item) => {
                            const isActive = primaryColor === item.color;

                            return (
                                <Stack key={item.color} align="center" gap={4}>
                                    <ActionIcon
                                        size="lg"
                                        radius="md"
                                        variant={isActive ? 'filled' : 'light'}
                                        color={item.color}
                                        onClick={() => {
                                            setPrimaryColor(item.color);
                                        }}
                                    />
                                    <Text
                                        className="text-[11px]!"
                                        fw={isActive ? 700 : 500}
                                        c={isActive ? undefined : 'dimmed'}
                                    >
                                        {item.label}
                                    </Text>
                                </Stack>
                            );
                        })}
                    </Group>
                </Box>

                <Box>
                    <Text size="xs" c="dimmed" fw={700} className="tracking-widest" mb="md">
                        ALERT POSITION
                    </Text>

                    <Group gap="xs" wrap="wrap">
                        {TOAST_POSITIONS.map((item) => {
                            const isActive = toastPosition === item.position;

                            return (
                                <Button
                                    size="xs"
                                    radius="md"
                                    variant={isActive ? 'filled' : 'light'}
                                    color={isActive ? primaryColor : 'gray'}
                                    onClick={() => {
                                        setToastPosition(item.position);
                                        toast.success(`Alert position set to ${item.label}`, {
                                            position: item.position,
                                        });
                                    }}
                                >
                                    <Text
                                        className="text-[11px]!"
                                        fw={isActive ? 700 : 500}
                                        c={isActive ? undefined : 'dimmed'}
                                    >
                                        {item.label}
                                    </Text>
                                </Button>
                            );
                        })}
                    </Group>
                </Box>
            </Popover.Dropdown>
        </Popover>
    );
};

export default AppearancePicker;
