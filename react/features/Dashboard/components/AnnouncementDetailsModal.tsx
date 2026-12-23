import { useEffect, useMemo, useState } from 'react';

import { Alert, Box, Center, Loader, Modal, Stack, Text } from '@mantine/core';
import { IconAlertTriangle } from '@tabler/icons-react';
import DOMPurify from 'dompurify';

import { getDashboardAnnouncementDetailsService } from '@features/Dashboard/services/dashboard.service';
import type { DashboardAnnouncement, DashboardAnnouncementDetails } from '@features/Dashboard/types';

type AnnouncementDetailsModalProps = {
    opened: boolean;
    announcement: DashboardAnnouncement | null;
    onClose: () => void;
};

/**
 * Sanitize the stored rich-text HTML, then collapse the editor's empty
 * spacer paragraphs (`<p>&nbsp;</p>`) that would otherwise render as tall
 * blank gaps. Blocks carrying text, images, tables, lists, or links stay.
 */
const sanitizeAnnouncementHtml = (html: string): string => {
    const template = document.createElement('template');
    template.innerHTML = DOMPurify.sanitize(html);

    template.content.querySelectorAll('p, div').forEach((element) => {
        const hasContent = element.querySelector('img, table, ul, ol, a, video, iframe, hr');
        const text = element.textContent?.replace(/\u00a0/g, '').trim();

        if (!hasContent && !text) element.remove();
    });

    // Bare top-level line breaks are editor spacers too; breaks inside a
    // paragraph of real text are meaningful and stay.
    Array.from(template.content.childNodes)
        .filter((node) => node.nodeName === 'BR')
        .forEach((node) => node.remove());

    return template.innerHTML;
};

/**
 * Read-only announcement body, mirroring the Blade details page which
 * injects the stored HTML content. Opening it marks the announcement as
 * viewed in the SP, so the parent refreshes the unviewed list on close.
 */
const AnnouncementDetailsModal = ({ opened, announcement, onClose }: AnnouncementDetailsModalProps) => {
    const [details, setDetails] = useState<DashboardAnnouncementDetails | null>(null);
    const [loading, setLoading] = useState(false);
    const [failed, setFailed] = useState(false);

    useEffect(() => {
        if (!opened || !announcement) return;

        let cancelled = false;

        setLoading(true);
        setFailed(false);
        setDetails(null);

        getDashboardAnnouncementDetailsService(announcement.id)
            .then((data) => {
                if (!cancelled) setDetails(data);
            })
            .catch(() => {
                if (!cancelled) setFailed(true);
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });

        return () => {
            cancelled = true;
        };
    }, [opened, announcement]);

    // The stored content is rich-text HTML from the Blade editor; sanitize
    // it (scripts, event handlers, javascript: URLs) before injecting,
    // while keeping formatting, tables, images, and links intact.
    const safeContent = useMemo(() => (details ? sanitizeAnnouncementHtml(details.content) : ''), [details]);

    return (
        <Modal
            opened={opened}
            onClose={onClose}
            title={details?.subject ?? announcement?.subject ?? ''}
            size="lg"
            centered
        >
            {loading ? (
                <Center py="xl">
                    <Loader />
                </Center>
            ) : failed || !details ? (
                <Alert icon={<IconAlertTriangle size={18} />} color="red" variant="light">
                    Failed to load the announcement.
                </Alert>
            ) : (
                <Stack gap="md">
                    <Text size="xs" c="dimmed">
                        {announcement?.fullname} &middot; {announcement?.timeAgo}
                    </Text>

                    {/* Sanitized stored announcement HTML, as rendered by the Blade details page. */}
                    <Box className="pf-announcement-content" dangerouslySetInnerHTML={{ __html: safeContent }} />
                </Stack>
            )}
        </Modal>
    );
};

export default AnnouncementDetailsModal;
