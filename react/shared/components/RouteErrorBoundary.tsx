import { Blockquote, Button, Paper, Stack, Text, Title } from '@mantine/core';
import { IconAlertTriangle, IconInfoCircle, IconReload } from '@tabler/icons-react';
import { useRouteError } from 'react-router-dom';

const RouteErrorBoundary = () => {
    const error = useRouteError();

    return (
        <Stack className="min-h-dvh w-full" justify="center" align="center" px="md">
            <Paper p={{ base: 30, sm: 50 }}>
                <Stack align="center" gap="md">
                    <div className="flex h-25 w-25 items-center justify-center rounded-full bg-[#eef2ff]">
                        <IconAlertTriangle size={55} color="#4c6ef5" />
                    </div>

                    <Title order={3} ta="center">
                        Something Went Wrong
                    </Title>

                    <Blockquote color="blue" iconSize={38} icon={<IconInfoCircle size={18} />}>
                        <Text c="dimmed" maw={460} ta="center">
                            Error reference:{' '}
                            {error instanceof Error ? error?.message : 'An unexpected error occurred.'}{' '}
                        </Text>
                    </Blockquote>

                    <Text c="dimmed" maw={460} ta="center">
                        Please try refreshing the page. If the problem persists, contact your administrator for
                        assistance.
                    </Text>

                    <Button size="md" leftSection={<IconReload size={18} />} onClick={() => window.location.reload()}>
                        Refresh the page
                    </Button>
                </Stack>
            </Paper>
        </Stack>
    );
};

export default RouteErrorBoundary;
