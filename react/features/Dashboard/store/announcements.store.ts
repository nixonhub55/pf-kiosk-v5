import { create } from 'zustand';

import { logError } from '@common/helpers';

import type { DashboardAnnouncementsState } from '@features/Dashboard/types';

import { getDashboardAnnouncementsService } from '../services/dashboard.service';

export const useDashboardAnnouncementsStore = create<DashboardAnnouncementsState>((set, get) => ({
    visible: false,
    announcements: [],
    fetching: false,
    fetched: false,
    lastUpdated: null,

    /**
     * `force` refetches even when the list was already loaded, which is what
     * the toolbar refresh control (and closing the details modal, after the
     * viewed announcement leaves the unviewed list) uses.
     */
    fetchAnnouncements: async (force = false) => {
        const { fetching, fetched } = get();

        if (fetching || (fetched && !force)) return;

        set({ fetching: true });

        try {
            const data = await getDashboardAnnouncementsService();

            set({
                visible: Boolean(data.visible),
                announcements: data.announcements ?? [],
                fetching: false,
                fetched: true,
                lastUpdated: Date.now(),
            });
        } catch (error) {
            logError(error, 'Failed to fetch dashboard announcements');
            set({ fetching: false });
            throw error;
        }
    },
}));
