import { Button, Paper, Stack, Text, Title } from '@mantine/core';
import { IconArrowLeft, IconLayoutDashboard, IconMoodSad } from '@tabler/icons-react';
import { useNavigate } from 'react-router-dom';

import { useThemeStore } from '@shared/store/theme.store';

const NotFound = () => {
    const primaryColor = useThemeStore((s) => s.primaryColor);

    const navigate = useNavigate();

    return (
        <Stack className="w-full h-full" justify="center" align="center">
            <Paper p={50}>
                <Stack align="center" gap="md">
                    <div className="w-25 h-25 rounded-full flex items-center justify-center bg-[#eef2ff]">
                        <IconMoodSad size={55} color="#4c6ef5" />
                    </div>

                    <Title c={primaryColor} order={1} size={80} fw={900}>
                        404
                    </Title>

                    <Title order={3}>Page Not Found</Title>

                    <Text c="dimmed" maw={460} ta="center">
                        Sorry, we couldn't find the page you're looking for. It may not exist, may have been moved, or
                        you may not have permission to access it.
                    </Text>

                    <Button
                        size="md"
                        leftSection={<IconLayoutDashboard size={18} />}
                        onClick={() => navigate('/user/dashboard')}
                    >
                        Back to Dashboard
                    </Button>

                    <Button variant="white" leftSection={<IconArrowLeft size={18} />} onClick={() => navigate(-1)}>
                        Go back
                    </Button>
                </Stack>
            </Paper>
        </Stack>
    );
};

export default NotFound;
