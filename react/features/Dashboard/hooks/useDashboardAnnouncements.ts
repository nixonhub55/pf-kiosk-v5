import { useCallback, useEffect } from 'react';

import { useDashboardAnnouncementsStore } from '@features/Dashboard/store/announcements.store';

export const useDashboardAnnouncements = () => {
    const { visible, announcements, fetching, fetched, lastUpdated, fetchAnnouncements } =
        useDashboardAnnouncementsStore();

    useEffect(() => {
        if (!fetched) fetchAnnouncements().catch(() => undefined);
    }, [fetched, fetchAnnouncements]);

    /** Force-refetches the list, bypassing the fetched-cache guard. */
    const refresh = useCallback(() => {
        fetchAnnouncements(true).catch(() => undefined);
    }, [fetchAnnouncements]);

    return {
        visible,
        announcements,
        fetching,
        lastUpdated,
        refresh,
    };
};
