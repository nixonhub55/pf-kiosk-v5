import { useEffect, useState } from 'react';

import { AppShell, Box, Center, Loader, ScrollArea, useMantineTheme } from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import { Outlet, useNavigation } from 'react-router-dom';

import { useSessionWatcher } from '@features/Auth/hooks/useSessionWatcher';
import { useAuthStore } from '@features/Auth/store';

import Footer from '@shared/components/common/Footer';
import Header from '@shared/components/common/Header';
import Navbar from '@shared/components/common/Navbar/Navbar';
import KaiyoWidget from '@shared/components/feature/KaiyoWidget';
import { useLayoutBreakpoint } from '@shared/hooks/useLayoutBreakpoint';
import { useThemeStore } from '@shared/store/theme.store';

const AppLayout = () => {
    const navigation = useNavigation();
    const theme = useMantineTheme();
    const colorScheme = useThemeStore((s) => s.colorScheme);

    const { desktop, mobile } = useLayoutBreakpoint();

    // Desktop:
    const [desktopOpened, { toggle: toggleDesktop, close: closeDesktop, open: openDesktop }] = useDisclosure(desktop);
    // Mobile:
    const [mobileOpened, { toggle: toggleMobile, close: closeMobile }] = useDisclosure(false);

    const [starred, setStarred] = useState<string[]>(() => {
        const stored = localStorage.getItem('starred');
        return stored ? JSON.parse(stored) : [];
    });

    const toggleStar = (path: string) => {
        setStarred((prev) => (prev.includes(path) ? prev.filter((p) => p !== path) : [...prev, path]));
    };

    useEffect(() => {
        localStorage.setItem('starred', JSON.stringify(starred));
    }, [starred]);

    const navbarWidth = desktop ? (desktopOpened ? 350 : 90) : 90;

    useEffect(() => {
        if (mobile) {
            closeDesktop();
            closeMobile();
            return;
        }

        if (desktop) {
            openDesktop();
        } else {
            closeDesktop();
        }
    }, [desktop, mobile]);

    useSessionWatcher();

    // Safety net: entering the app after login should never leave the
    // full-page loader (set by useLogin) stuck on.
    const setLoadingUser = useAuthStore((s) => s.setLoadingUser);
    useEffect(() => {
        setLoadingUser(false);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    return (
        <AppShell
            layout={desktop ? 'alt' : undefined}
            style={{ position: 'relative', zIndex: 1 }}
            header={{ height: 60 }}
            footer={{ height: 60 }}
            navbar={{
                width: mobile ? 350 : navbarWidth,
                breakpoint: 'sm',
                collapsed: {
                    mobile: !mobileOpened,
                    desktop: false,
                },
            }}
        >
            <Header
                desktopOpened={desktopOpened}
                toggleDesktop={toggleDesktop}
                mobileOpened={mobileOpened}
                toggleMobile={toggleMobile}
                starred={starred}
                toggleStar={toggleStar}
            />

            <Navbar mini={!desktopOpened} starred={starred} />

            <AppShell.Main
                component={ScrollArea}
                className="h-full"
                bg={colorScheme === 'dark' ? theme.colors.dark[6] : theme.colors.gray[0]}
            >
                <div className={mobile ? 'p-2' : 'p-5'}>
                    <Box
                        bg={colorScheme === 'dark' ? theme.colors.dark[8] : 'white'}
                        className="min-h-[calc(100vh-160px)] rounded-2xl p-2 md:p-5 flex w-full!"
                    >
                        {navigation.state === 'loading' ? (
                            <Center className="h-full! w-full">
                                <Loader size="sm" />
                            </Center>
                        ) : (
                            <Box className="w-full flex-1">
                                <Outlet />
                            </Box>
                        )}
                    </Box>
                </div>
            </AppShell.Main>

            <Footer />
            <KaiyoWidget />
        </AppShell>
    );
};

export default AppLayout;
