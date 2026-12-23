import { create } from 'zustand';

import { logError } from '@common/helpers';

import type { DashboardScheduleState } from '@features/Dashboard/types';

import { getDashboardScheduleEventsService } from '../services/dashboard.service';

export const useDashboardScheduleStore = create<DashboardScheduleState>((set, get) => ({
    visible: false,
    events: [],
    fetching: false,
    fetched: false,
    lastUpdated: null,

    /**
     * `force` refetches even when the events were already loaded, which is
     * what the toolbar refresh control uses to bypass the fetched-cache
     * guard. Blade reloads the events on every calendar render.
     */
    fetchEvents: async (force = false) => {
        const { fetching, fetched } = get();

        if (fetching || (fetched && !force)) return;

        set({ fetching: true });

        try {
            const data = await getDashboardScheduleEventsService();

            set({
                visible: Boolean(data.visible),
                events: data.events ?? [],
                fetching: false,
                fetched: true,
                lastUpdated: Date.now(),
            });
        } catch (error) {
            logError(error, 'Failed to fetch dashboard schedule events');
            set({ fetching: false });
            throw error;
        }
    },
}));
