import { Box, Card, Grid, Image, Stack, Text, Title } from '@mantine/core';
import { Outlet } from 'react-router-dom';

import login from '@assets/login.png';
import payfactor from '@assets/logo.png';

import ProductBuildInfo from '@shared/components/common/ProductBuildInfo';
import { useBreakpoint } from '@shared/hooks/useBreakpoint';
import { useThemeStore } from '@shared/store/theme.store';

const AuthLayout = () => {
    const colorScheme = useThemeStore((s) => s.colorScheme);

    return (
        <section className="min-h-screen bg-gray-100">
            <div className="min-h-screen flex items-center justify-center p-4 sm:p-6 lg:p-8">
                <Card shadow="xl" p={0} radius="md" className="w-full max-w-7xl overflow-hidden">
                    <Grid gap={0}>
                        {/* Marketing */}
                        <Grid.Col
                            className="bg-radial-[at_15%_25%] from-white to-blue-500 to-100%"
                            span={{ base: 12, lg: 7 }}
                            h={useBreakpoint(1200) ? 795 : undefined}
                        >
                            <Box px={{ base: 24, lg: 60, xl: 80 }} py={{ base: 32, lg: 50 }}>
                                <Image w={{ base: 100, lg: 120 }} src={payfactor} mb="xl" />

                                <Title
                                    size="clamp(28px, 3vw, 35px)"
                                    className="leading-tight!"
                                    mb="xs"
                                    c={colorScheme === 'dark' ? 'white' : 'dark'}
                                >
                                    <span className="text-[#0B629D]">All Your HR Services</span> <br /> in One Place
                                </Title>

                                <Text c="dark" className="opacity-80" size="sm" maw={560}>
                                    Access your <b>payslips</b>, <b>attendance</b>, <b>leave balances</b>, and benefit
                                    records anytime, anywhere. File leave, overtime, and other applications and track
                                    their status — all in one self-service portal made for employees.
                                </Text>
                            </Box>

                            {useBreakpoint(1200) && <Image src={login} className="hidden! lg:block!" />}
                        </Grid.Col>

                        {/* Login */}
                        <Grid.Col span={{ base: 12, lg: 5 }}>
                            <Box
                                className="flex flex-col min-h-full"
                                p={{
                                    base: 24,
                                    sm: 32,
                                    lg: 40,
                                }}
                            >
                                {/* {useBreakpoint(1200) && (
                                    <Title
                                        c="blue"
                                        mb="xl"
                                        className="hidden! lg:block! text-center lg:text-left absolute top-10 text-blue-500"
                                    >
                                        Welcome to Payfactor Employee Kiosk
                                    </Title>
                                )} */}

                                <div className="flex-1 flex items-center">
                                    <div
                                        className={useBreakpoint(1200) ? 'w-full max-w-md mx-auto' : 'w-full  mx-auto'}
                                    >
                                        <Outlet />
                                    </div>
                                </div>

                                <Stack gap="sm" align="center" mt="xl">
                                    <Text size="xs" c="dimmed" ta="center">
                                        © {new Date().getFullYear()} OGIS Philippines, Inc.
                                        <br />
                                        All rights reserved.
                                    </Text>

                                    <ProductBuildInfo />
                                </Stack>
                            </Box>
                        </Grid.Col>
                    </Grid>
                </Card>
            </div>
        </section>
    );
};

export default AuthLayout;
