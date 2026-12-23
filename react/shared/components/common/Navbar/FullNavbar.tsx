import { useEffect, useState } from 'react';

import { AppShell, Box, Card, Divider, Group, Image, NavLink, ScrollArea, Tabs, Tooltip } from '@mantine/core';
import { IconPuzzle, IconStarFilled } from '@tabler/icons-react';
import { NavLink as RouterNavLink, useLocation } from 'react-router-dom';

import logo from '@assets/ogis-logo.png';

import { hasPermission } from '@features/Auth/helpers';
import { useAuthStore } from '@features/Auth/store';

import { appRoutes } from '@routes/app-routes';

import ProfileMenu from '@shared/components/feature/ProfileMenu';
import TabsTab from '@shared/components/ui/TabsTab';
import { useLayoutBreakpoint } from '@shared/hooks/useLayoutBreakpoint';
import { RouteStatus } from '@shared/types';

type FullNavbarProps = {
    starred: string[];
};

export const getStatusIndicator = (status?: RouteStatus) => {
    if (!status || status === RouteStatus.Active) return undefined;

    const config = {
        [RouteStatus.UnderDevelopment]: {
            label: 'Coming Soon',
            color: 'yellow',
        },
        [RouteStatus.Maintenance]: {
            label: 'Under Maintenance',
            color: 'blue',
        },
        [RouteStatus.Deprecated]: {
            label: 'No Longer Available',
            color: 'gray',
        },
    }[status];

    if (!config) return undefined;

    return (
        <Tooltip label={config.label} withArrow>
            <Box w={7} h={7} bg={`${config.color}.6`} className="animate-pulse rounded-full cursor-help" />
        </Tooltip>
    );
};

const FullNavbar = ({ starred }: FullNavbarProps) => {
    const { user } = useAuthStore();

    const location = useLocation();

    const { desktop } = useLayoutBreakpoint();

    const isRouteActive = (path: string) => {
        return location.pathname.startsWith(`/user/${path}`);
    };

    const [openedMenus, setOpenedMenus] = useState<string[]>([]);
    const [activeTab, setActiveTab] = useState<string | null>('pages');

    const tabs = [
        { label: 'Pages', value: 'pages', leftSection: <IconPuzzle size={14} /> },
        { label: 'Starred', value: 'starred', leftSection: <IconStarFilled size={14} /> },
    ];

    const navItems = appRoutes;

    const isMenuOpened = (path: string) => {
        return openedMenus.includes(path);
    };

    const toggleMenu = (path: string) => {
        setOpenedMenus((current) =>
            current.includes(path) ? current.filter((item) => item !== path) : [...current, path]
        );
    };

    const renderStarred = (items: typeof navItems, parentPath = ''): React.ReactNode[] => {
        return items
            .map((item) => {
                if (!hasPermission(user?.menus, item.handle?.permission)) return null;

                const fullPath = `${parentPath}/${item.path}`;
                const route = `/user${fullPath}`;

                const Icon = item.handle?.icon;

                if (item.children?.length) {
                    const children = renderStarred(item.children, fullPath).filter(Boolean);

                    if (starred.includes(route)) {
                        return (
                            <NavLink
                                key={route}
                                label={item.handle?.label}
                                leftSection={Icon ? <Icon size={18} /> : null}
                                component={RouterNavLink}
                                to={route}
                                className="rounded-lg"
                            />
                        );
                    }

                    if (children.length > 0) {
                        return (
                            <NavLink
                                key={route}
                                label={item.handle?.label}
                                leftSection={Icon ? <Icon size={18} /> : null}
                                childrenOffset={20}
                                className="rounded-lg"
                            >
                                {children}
                            </NavLink>
                        );
                    }

                    return null;
                }

                if (!starred.includes(route)) return null;

                return (
                    <NavLink
                        key={route}
                        label={item.handle?.label}
                        leftSection={Icon ? <Icon size={16} /> : null}
                        component={RouterNavLink}
                        to={route}
                        className="rounded-lg"
                    />
                );
            })
            .filter(Boolean);
    };

    useEffect(() => {
        const activeMenus = navItems.filter((item) => isRouteActive(item.path!)).map((item) => item.path) as string[];

        setOpenedMenus(activeMenus);
    }, [location.pathname]);

    return (
        <AppShell.Navbar className="p-3" bg={desktop ? '' : 'transparent'} zIndex={1000}>
            <Box w={330} h="100%" className="rounded-2xl" bg="white">
                <Card padding="md" radius={20} withBorder className="h-full ">
                    <AppShell.Section>
                        <Group justify="center">
                            <Image h={desktop ? 100 : 80} w="auto" fit="contain" src={logo} alt="Logo" />
                        </Group>
                        <Tabs value={activeTab} onChange={setActiveTab} variant="pills" defaultValue="pages" mt="md">
                            <Tabs.List grow justify="space-between" bg="gray.1" className="rounded-lg mb-3">
                                {tabs.map((tab, index) => {
                                    const isFirst = index === 0;
                                    const isLast = index === tabs.length - 1;

                                    return (
                                        <TabsTab
                                            key={index}
                                            label={tab.label}
                                            value={tab.value}
                                            isFirst={isFirst}
                                            isLast={isLast}
                                            leftSection={tab.leftSection}
                                        />
                                    );
                                })}
                            </Tabs.List>
                        </Tabs>
                    </AppShell.Section>

                    <Divider />

                    <AppShell.Section grow component={ScrollArea} className="py-3" scrollbarSize={0}>
                        <Tabs value={activeTab} onChange={setActiveTab} variant="pills">
                            <Tabs.Panel value="pages" className="space-y-1">
                                {navItems.map((item) => {
                                    const Icon = item.handle?.icon;
                                    const showInSidebar = item.handle?.sidebar;

                                    // Hide this route completely if the parent permission is false
                                    if (!hasPermission(user?.menus, item.handle?.permission)) {
                                        return null;
                                    }

                                    if (!showInSidebar) {
                                        // Parent hidden in sidebar show as a page linkkk
                                        return (
                                            <NavLink
                                                key={item.path}
                                                label={item.handle?.label}
                                                leftSection={Icon ? <Icon size={18} /> : null}
                                                rightSection={getStatusIndicator(item.handle?.status)}
                                                component={RouterNavLink}
                                                to={`/user/${item.path}`}
                                                className="rounded-lg"
                                            />
                                        );
                                    }

                                    const visibleChildren =
                                        item.children?.filter(
                                            (child) =>
                                                (child.handle?.sidebarRoot || child.handle?.sidebar) &&
                                                hasPermission(user?.menus, child.handle?.permission)
                                        ) || [];

                                    // if (!visibleChildren.length) return null; // hide if all route permission is false

                                    if (visibleChildren.length > 0) {
                                        // Collapsible parent
                                        return (
                                            <NavLink
                                                key={item.path}
                                                label={item.handle?.label}
                                                leftSection={Icon ? <Icon size={18} /> : null}
                                                childrenOffset={20}
                                                className="rounded-lg mb-1"
                                                opened={isMenuOpened(item.path as string)}
                                                onChange={() => toggleMenu(item.path as string)}
                                            >
                                                {visibleChildren.map((child) => {
                                                    const ChildIcon = child.handle?.icon;
                                                    // const subChildren =
                                                    //     child.children?.filter((sub: any) => sub.handle?.sidebar) || [];
                                                    const subChildren =
                                                        child.children?.filter(
                                                            (sub) =>
                                                                sub.handle?.sidebar &&
                                                                hasPermission(user?.menus, sub.handle?.permission)
                                                        ) ?? [];

                                                    if (subChildren.length > 0) {
                                                        return (
                                                            <NavLink
                                                                key={child.path}
                                                                label={child.handle?.label}
                                                                leftSection={ChildIcon ? <ChildIcon size={16} /> : null}
                                                                rightSection={getStatusIndicator(child.handle?.status)}
                                                                childrenOffset={30}
                                                                className="rounded-lg mb-1"
                                                                // opened={isMenuOpened(`${item.path}/${child.path}`)}
                                                                // onChange={() => toggleMenu(`${item.path}/${child.path}`)}
                                                            >
                                                                {subChildren.map((sub) => {
                                                                    const SubIcon = sub.handle?.icon;
                                                                    return (
                                                                        <NavLink
                                                                            key={sub.path}
                                                                            label={sub.handle?.label}
                                                                            leftSection={
                                                                                SubIcon ? <SubIcon size={14} /> : null
                                                                            }
                                                                            rightSection={getStatusIndicator(
                                                                                sub.handle?.status
                                                                            )}
                                                                            component={RouterNavLink}
                                                                            to={`/user/${item.path}/${child.path}/${sub.path}`}
                                                                            className="rounded-lg mb-1"
                                                                        />
                                                                    );
                                                                })}
                                                            </NavLink>
                                                        );
                                                    }

                                                    if (child.handle?.external) {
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
                                                        <NavLink
                                                            key={child.path}
                                                            label={child.handle?.label}
                                                            leftSection={ChildIcon ? <ChildIcon size={16} /> : null}
                                                            rightSection={getStatusIndicator(child.handle?.status)}
                                                            component={RouterNavLink}
                                                            to={`/user/${item.path}/${child.path}`}
                                                            className="rounded-lg mb-1"
                                                        />
                                                    );
                                                })}
                                            </NavLink>
                                        );
                                    }

                                    // Parent has no visible children, normal page linkk
                                    return (
                                        <NavLink
                                            key={item.path}
                                            label={item.handle?.label}
                                            leftSection={Icon ? <Icon size={18} /> : null}
                                            rightSection={getStatusIndicator(item.handle?.status)}
                                            component={RouterNavLink}
                                            to={`/user/${item.path}`}
                                            className="rounded-lg"
                                        />
                                    );
                                })}
                            </Tabs.Panel>

                            <Tabs.Panel value="starred" className="space-y-1">
                                {renderStarred(navItems)}
                            </Tabs.Panel>
                        </Tabs>
                    </AppShell.Section>

                    <AppShell.Section>
                        <ProfileMenu />
                    </AppShell.Section>
                </Card>
            </Box>
        </AppShell.Navbar>
    );
};

export default FullNavbar;
