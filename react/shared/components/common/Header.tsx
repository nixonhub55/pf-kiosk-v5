import { useMemo } from 'react';

import { ActionIcon, AppShell, Box, Breadcrumbs, Burger, Button, Group, Menu, Text, TextInput } from '@mantine/core';
import { useViewportSize } from '@mantine/hooks';
import { Spotlight, spotlight } from '@mantine/spotlight';
import {
    IconDotsVertical,
    IconLayoutSidebarLeftCollapse,
    IconLayoutSidebarLeftExpand,
    IconSearch,
    IconStar,
    IconStarFilled,
} from '@tabler/icons-react';
import { useNavigate } from 'react-router-dom';

import { buildSpotlightActions } from '@common/helpers';

import { Permissions } from '@features/Auth/constants';
import { filterRoutes, usePermission } from '@features/Auth/helpers';
import { useAuthStore } from '@features/Auth/store';

import { appRoutes } from '@routes/app-routes';

import AppearancePicker from '@shared/components/AppearancePicker';
import CopyActionButton from '@shared/components/common/CopyActionButton';
import DropdownResourcesLinks from '@shared/components/feature/DropdownResourcesLinks';
import { useBreadcrumbs } from '@shared/hooks/useBreadCrumbs';
import { useBreakpoint } from '@shared/hooks/useBreakpoint';
import { useLayoutBreakpoint } from '@shared/hooks/useLayoutBreakpoint';
import { useThemeStore } from '@shared/store/theme.store';

type HeaderProps = {
    desktopOpened: boolean;
    toggleDesktop: () => void;

    mobileOpened: boolean;
    toggleMobile: () => void;

    starred: string[];
    toggleStar: (path: string) => void;
};

const Header = ({ desktopOpened, toggleDesktop, mobileOpened, toggleMobile, starred, toggleStar }: HeaderProps) => {
    const { user } = useAuthStore();
    const { can } = usePermission();
    const primaryColor = useThemeStore((s) => s.primaryColor);

    const breadcrumbs = useBreadcrumbs();
    const navigate = useNavigate();

    const { mobile } = useLayoutBreakpoint();

    const filteredRoutes = filterRoutes(appRoutes, user?.menus);

    const actions = useMemo(() => buildSpotlightActions(filteredRoutes, navigate), [navigate, filteredRoutes]);

    const { width } = useViewportSize();
    const showBreadcrumbs = useBreakpoint(1125) || width <= 991;

    return (
        <>
            <AppShell.Header className="px-5" styles={{ header: { zIndex: '9999' } }}>
                <div className="flex justify-between items-center h-full">
                    <Group h="100%">
                        {mobile ? (
                            <Burger opened={mobileOpened} onClick={toggleMobile} size="sm" />
                        ) : (
                            <ActionIcon variant="light" onClick={toggleDesktop}>
                                {desktopOpened ? (
                                    <IconLayoutSidebarLeftCollapse size={18} />
                                ) : (
                                    <IconLayoutSidebarLeftExpand size={18} />
                                )}
                            </ActionIcon>
                        )}

                        {/* <Box>
                            <ActionIcon onClick={spotlight.open} variant="white">
                                <IconSearch size={16} />
                            </ActionIcon>
                        </Box> */}

                        <Box>
                            <TextInput
                                visibleFrom="md"
                                onClick={spotlight.open}
                                placeholder="Search page"
                                leftSection={<IconSearch size={16} />}
                                readOnly
                            />
                            <ActionIcon onClick={spotlight.open} hiddenFrom="md" variant="white">
                                <IconSearch size={16} />
                            </ActionIcon>
                        </Box>

                        <CopyActionButton />

                        {showBreadcrumbs && (
                            <Breadcrumbs>
                                <div className="flex justify-between">
                                    {breadcrumbs.slice(width <= 600 ? -1 : 0).map((item, index) => {
                                        const isLast = index === breadcrumbs.length - 1;
                                        const isStarred = starred.includes(item?.path!);
                                        return (
                                            <Group key={index} gap={4}>
                                                <Button
                                                    variant="white"
                                                    c={primaryColor}
                                                    size="xs"
                                                    onClick={() => navigate(item?.path!)}
                                                    leftSection={item?.icon ? <item.icon size={16} /> : null}
                                                    disabled={item?.disabled}
                                                >
                                                    {item?.label}
                                                </Button>

                                                {isLast && (
                                                    <ActionIcon
                                                        variant="white"
                                                        c={primaryColor}
                                                        size="sm"
                                                        onClick={() => toggleStar(item?.path!)}
                                                    >
                                                        {isStarred ? <IconStarFilled /> : <IconStar />}
                                                    </ActionIcon>
                                                )}
                                            </Group>
                                        );
                                    })}
                                </div>
                            </Breadcrumbs>
                        )}
                    </Group>

                    <Group h="100%" gap="xs">
                        {/* Desktop */}
                        <Group visibleFrom="md">
                            <AppearancePicker />

                            <DropdownResourcesLinks />

                            {/* <Box>
                                <TextInput
                                    visibleFrom="md"
                                    onClick={spotlight.open}
                                    placeholder="How can i help you ?"
                                    leftSection={<IconSearch size={16} />}
                                    readOnly
                                />
                                <ActionIcon onClick={spotlight.open} hiddenFrom="md" variant="white">
                                    <IconSearch size={16} />
                                </ActionIcon>
                            </Box> */}

                            {/* <ActionIcon
                                variant="white"
                                c={primaryColor}
                                size="md"
                                onClick={() => navigate(`/user/system-settings/general/authorization/${user?.userId}`)}
                            >
                                <IconSettings size={18} />
                            </ActionIcon> */}
                        </Group>

                        {/* Tablet/mobile */}
                        <Box hiddenFrom="md">
                            <Menu position="bottom-end">
                                <Menu.Target>
                                    <ActionIcon variant="light" c={primaryColor} size="md">
                                        <IconDotsVertical size={18} />
                                    </ActionIcon>
                                </Menu.Target>

                                <Menu.Dropdown onClick={(e) => e.stopPropagation()}>
                                    {can(Permissions.Resources.Root) && (
                                        <Box px="xs" py={2}>
                                            <DropdownResourcesLinks />
                                        </Box>
                                    )}

                                    {can(Permissions.SystemSettings.General.Authorization.Root) && (
                                        <Menu.Item
                                            onClick={() =>
                                                navigate(`/user/system-settings/general/authorization/${user?.userId}`)
                                            }
                                            c={primaryColor}
                                        >
                                            <Text size="xs" fw={600}>
                                                Authorization
                                            </Text>
                                        </Menu.Item>
                                    )}
                                </Menu.Dropdown>
                            </Menu>
                        </Box>
                    </Group>
                </div>
            </AppShell.Header>

            <Spotlight
                actions={actions}
                nothingFound="Nothing found..."
                highlightQuery
                limit={7}
                searchProps={{
                    leftSection: <IconSearch size={20} />,
                    placeholder: 'Search...',
                }}
            />
        </>
    );
};
export default Header;
