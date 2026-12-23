import { useState } from 'react';

import { Box, Button, Card, Center, Group, Loader, Stack, Text, ThemeIcon } from '@mantine/core';
import { IconSpeakerphone } from '@tabler/icons-react';
import { useNavigate } from 'react-router-dom';

import AnnouncementDetailsModal from '@features/Dashboard/components/AnnouncementDetailsModal';
import { useDashboardAnnouncements } from '@features/Dashboard/hooks/useDashboardAnnouncements';
import { useDashboardCards } from '@features/Dashboard/hooks/useDashboardCards';
import type { DashboardAnnouncement } from '@features/Dashboard/types';

import SectionTitle from '@shared/components/common/SectionTitle';
import TableRefreshControl from '@shared/components/common/TableRefreshControl';
import { useThemeStore } from '@shared/store/theme.store';

/**
 * Announcements widget from the Blade dashboard: the unviewed announcements
 * addressed to the employee ("<poster> posted about "<subject>" <time_ago>").
 * Clicking one opens its content in a modal, which marks it viewed.
 */
const Announcement = () => {
    const navigate = useNavigate();
    const { visible, announcements, fetching, lastUpdated, refresh } = useDashboardAnnouncements();
    const { approver } = useDashboardCards();
    const [selected, setSelected] = useState<DashboardAnnouncement | null>(null);
    const primaryColor = useThemeStore((s) => s.primaryColor);

    const handleClose = () => {
        setSelected(null);

        // Opening an announcement marks it viewed, so the list changes.
        refresh();
    };

    // No card at all while loading the first fetch, when the widget is
    // hidden in customization, or when there is nothing unread to show.
    if (visible !== true || (announcements.length === 0 && !fetching && !approver)) return null;

    return (
        <>
            <Card withBorder radius="md" padding="lg">
                <Stack gap="md">
                    <Group justify="space-between" gap="sm" wrap="nowrap">
                        <Group gap="sm" wrap="nowrap">
                            <ThemeIcon size={36} radius="md" variant="light">
                                <IconSpeakerphone size={20} />
                            </ThemeIcon>

                            <SectionTitle
                                title="Announcements"
                                subtitle="Unread announcements addressed to you"
                                mb="0"
                                xs
                            />
                        </Group>

                        <Group gap="xs">
                            {approver && <Button size="xs" onClick={() => navigate('/user/announcements/new')}>
                                Create announcement
                            </Button>}
                            <TableRefreshControl lastUpdated={lastUpdated} loading={fetching} onRefresh={refresh} />
                        </Group>
                    </Group>

                    {fetching && announcements.length === 0 ? (
                        <Center py="xl">
                            <Loader />
                        </Center>
                    ) : (
                        <Stack gap={4}>
                            {announcements.map((announcement) => (
                                <Box
                                    key={announcement.id}
                                    component="button"
                                    type="button"
                                    onClick={() => setSelected(announcement)}
                                    className="w-full cursor-pointer rounded-md p-2 text-left transition-colors hover:bg-gray-50 dark:hover:bg-white/5"
                                >
                                    <Text size="sm">
                                        <Text component="span" fw={600}>
                                            {announcement.fullname}
                                        </Text>{' '}
                                        posted about &ldquo;
                                        <Text component="span" fw={700} c={primaryColor}>
                                            {announcement.subject}
                                        </Text>
                                        &rdquo;{' '}
                                        <Text component="span" c="dimmed">
                                            {announcement.timeAgo}
                                        </Text>
                                    </Text>
                                </Box>
                            ))}
                        </Stack>
                    )}
                </Stack>
            </Card>

            <AnnouncementDetailsModal opened={selected !== null} announcement={selected} onClose={handleClose} />
        </>
    );
};

export default Announcement;
