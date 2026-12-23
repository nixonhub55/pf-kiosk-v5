import { create } from 'zustand';

import { logError } from '@common/helpers';

import type { DashboardCardsState } from '@features/Dashboard/types';

import { getDashboardCardsService } from '../services/dashboard.service';

export const useDashboardCardsStore = create<DashboardCardsState>((set, get) => ({
    applications: [],
    approvals: [],
    approver: false,
    fetching: false,
    fetched: false,
    lastUpdated: null,

    /**
     * `force` refetches even when the cards were already loaded, which is what
     * the toolbar refresh control uses to bypass the fetched-cache guard.
     */
    fetchCards: async (force = false) => {
        const { fetching, fetched } = get();

        if (fetching || (fetched && !force)) return;

        set({ fetching: true });

        try {
            const data = await getDashboardCardsService();

            set({
                applications: data.applications ?? [],
                approvals: data.approvals ?? [],
                approver: Boolean(data.approver),
                fetching: false,
                fetched: true,
                lastUpdated: Date.now(),
            });
        } catch (error) {
            logError(error, 'Failed to fetch dashboard cards');
            set({ fetching: false });
            throw error;
        }
    },
}));
