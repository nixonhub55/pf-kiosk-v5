import { useEffect, useState } from 'react';

import { Badge, Box, Card, Divider, Group, LoadingOverlay, SimpleGrid, Text, Title } from '@mantine/core';

import { useAuthStore } from '@features/Auth/store';

import ProductBuildInfo from '@shared/components/common/ProductBuildInfo';
import SectionTitle from '@shared/components/common/SectionTitle';

const AccountInformation = () => {
    const { user, license, fetchLicense } = useAuthStore();
    const [loading, setLoading] = useState(true);

    const details = Array.isArray(license?.details) ? license.details : license?.details ? [license.details] : [];

    useEffect(() => {
        const loadLicense = async () => {
            try {
                await fetchLicense();
            } finally {
                setLoading(false);
            }
        };

        loadLicense();
    }, [fetchLicense]);

    return (
        <div className="space-y-3">
            <Box className="space-y-3">
                <SectionTitle title="Product Information" order={5} />
                <ProductBuildInfo />
            </Box>

            <Divider my="lg" />

            <Box className="space-y-3">
                <SectionTitle title="License Information" order={5} />

                <SimpleGrid cols={2}>
                    <Title order={6} c="dark">
                        Product Key
                    </Title>
                    <Text size="sm">N/A</Text>

                    <Title order={6} c="dark">
                        License To
                    </Title>
                    <Text size="sm">{user?.companyName}</Text>

                    <Title order={6} c="dark">
                        License Type
                    </Title>
                    <Text size="sm">Perpetual</Text>
                </SimpleGrid>
            </Box>

            <Divider my="lg" />

            <Box className="space-y-3">
                <Group justify="space-between" align="center" mb="lg">
                    <SectionTitle title="License Details" order={5} mb={0} />

                    <Group gap="xs">
                        <Text size="sm" c="dimmed">
                            Total of
                        </Text>

                        <Badge variant="light">{license?.limit ?? 0}</Badge>

                        <Text size="sm" c="dark">
                            license
                        </Text>
                    </Group>
                </Group>

                <Card className="relative" withBorder>
                    <LoadingOverlay visible={loading} zIndex={10} overlayProps={{ radius: 'xs', blur: 1 }} />

                    <SectionTitle title="Number of Employees per Database:" order={6} />

                    <SimpleGrid cols={2} spacing="xs">
                        {details.map((d) => (
                            <>
                                <Title order={6} c="dark">
                                    {d.name}
                                </Title>

                                <Text size="sm">{d.identity_count}</Text>
                            </>
                        ))}

                        <Title order={6} c="dark">
                            Remaining License
                        </Title>

                        <Text size="sm">{license?.remaining ?? 0}</Text>
                    </SimpleGrid>
                </Card>
            </Box>
        </div>
    );
};

export default AccountInformation;
