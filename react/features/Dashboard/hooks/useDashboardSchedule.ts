import { useCallback, useEffect } from 'react';

import { useDashboardScheduleStore } from '@features/Dashboard/store/schedule.store';

export const useDashboardSchedule = () => {
    const { visible, events, fetching, fetched, lastUpdated, fetchEvents } = useDashboardScheduleStore();

    useEffect(() => {
        if (!fetched) fetchEvents().catch(() => undefined);
    }, [fetched, fetchEvents]);

    /** Force-refetches the events, bypassing the fetched-cache guard. */
    const refresh = useCallback(() => {
        fetchEvents(true).catch(() => undefined);
    }, [fetchEvents]);

    return {
        visible,
        events,
        fetching,
        lastUpdated,
        refresh,
    };
};
