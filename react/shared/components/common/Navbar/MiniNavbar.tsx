import { useState } from 'react';

import { AppShell, Box, Card, Center, Divider, Image, NavLink, Popover, Stack, Text, Tooltip } from '@mantine/core';
import { NavLink as RouterNavLink, useLocation } from 'react-router-dom';

import logo from '@assets/ogis-logo.png';

import { hasPermission } from '@features/Auth/helpers';
import { useAuthStore } from '@features/Auth/store';

import { appRoutes } from '@routes/app-routes';

import { getStatusIndicator } from '@shared/components/common/Navbar/FullNavbar';
import MiniMenuItem from '@shared/components/common/Navbar/MiniMenuItem';
import ProfileMenu from '@shared/components/feature/ProfileMenu';
import { useLayoutBreakpoint } from '@shared/hooks/useLayoutBreakpoint';
import { RouteStatus } from '@shared/types';

const MiniNavbar = () => {
    const { user } = useAuthStore();
    const location = useLocation();

    const { tabletLayout } = useLayoutBreakpoint();

    const [openedPopover, setOpenedPopover] = useState<string | null>(null);

    const isActive = (path: string) => {
        return location.pathname.startsWith(`/user/${path}`);
    };

    return (
        <AppShell.Navbar className="p-3">
            <Card px={0} radius={20} withBorder className="h-full">
                <AppShell.Section mb="md" px="sm">
                    <Image src={logo} alt="OGIS Logo" width={80} height={50} />
                </AppShell.Section>

                <AppShell.Section grow>
                    <Stack align="center" gap="sm">
                        {appRoutes.map((item) => {
                            const Icon = item.handle?.icon;

                            if (!item.handle?.sidebar || !hasPermission(user?.menus, item.handle?.permission)) {
                                return null;
                            }

                            if (!Icon) return null;

                            const children =
                                item.children?.filter(
                                    (child) =>
                                        child.handle?.sidebar && hasPermission(user?.menus, child.handle?.permission)
                                ) ?? [];

                            const active = isActive(item.path!);

                            const iconButton = (
                                <Center
                                    w={40}
                                    h={40}
                                    className="rounded-lg cursor-pointer"
                                    component={children.length ? undefined : RouterNavLink}
                                    to={children.length ? '' : `/user/${item.path}`}
                                    bg={active ? 'blue.1' : undefined}
                                    c={active ? 'blue.7' : undefined}
                                    style={{
                                        transition: 'all .2s ease',
                                    }}
                                >
                                    <Icon size={20} />
                                </Center>
                            );

                            if (children.length > 0) {
                                return (
                                    <Popover
                                        key={item.path}
                                        position={tabletLayout ? 'right-end' : 'right-start'}
                                        shadow="md"
                                        withArrow
                                        offset={15}
                                        opened={openedPopover === item.path}
                                        onChange={(opened) => setOpenedPopover(opened ? item.path! : null)}
                                    >
                                        <Popover.Target>
                                            <div
                                                onMouseEnter={() => setOpenedPopover(item.path!)}
                                                onMouseLeave={() => setOpenedPopover(null)}
                                            >
                                                {iconButton}
                                            </div>
                                        </Popover.Target>

                                        <Popover.Dropdown
                                            onMouseEnter={() => setOpenedPopover(item.path!)}
                                            onMouseLeave={() => setOpenedPopover(null)}
                                        >
                                            <Stack gap={4}>
                                                <Box>
                                                    <Text c="dimmed" size="xs" px="sm" fw={700}>
                                                        {item.handle?.label}
                                                    </Text>
                                                    <Divider mt="xs" />
                                                </Box>

                                                {children.map((child) => {
                                                    if (child.handle?.external) {
                                                        const ChildIcon = child.handle?.icon;

                                                        return (
                                                            <NavLink
                                                                key={child.path}
                                                                label={child.handle?.label}
                                                                leftSection={Icon ? <ChildIcon size={18} /> : null}
                                                                rightSection={getStatusIndicator(child.handle?.status)}
                                                                component="a"
                                                                href={child.handle.href}
                                                                target="_blank"
                                                                rel="noopener noreferrer"
                                                                className={
                                                                    child.handle?.status ===
                                                                    RouteStatus.UnderDevelopment
                                                                        ? 'rounded-lg mb-1 opacity-60'
                                                                        : 'rounded-lg mb-1'
                                                                }
                                                                onClick={(event) => {
                                                                    if (
                                                                        child.handle?.status ===
                                                                        RouteStatus.UnderDevelopment
                                                                    ) {
                                                                        event.preventDefault();
                                                                    }
                                                                }}
                                                            />
                                                        );
                                                    }
                                                    return (
                                                        <MiniMenuItem
                                                            key={child.path}
                                                            item={child}
                                                            parentPath={item.path!}
                                                        />
                                                    );
                                                })}
                                            </Stack>
                                        </Popover.Dropdown>
                                    </Popover>
                                );
                            }

                            return (
                                <Tooltip key={item.path} label={item.handle?.label} position="right" withArrow>
                                    {iconButton}
                                </Tooltip>
                            );
                        })}
                    </Stack>
                </AppShell.Section>

                <AppShell.Section>
                    <ProfileMenu mini />
                </AppShell.Section>
            </Card>
        </AppShell.Navbar>
    );
};

export default MiniNavbar;
