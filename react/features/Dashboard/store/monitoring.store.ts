import { create } from 'zustand';

import { logError } from '@common/helpers';

import type { DashboardMonitoringState } from '@features/Dashboard/types';

import { getDashboardMonitoringService } from '../services/dashboard.service';

export const useDashboardMonitoringStore = create<DashboardMonitoringState>((set, get) => ({
    approver: false,
    monitoring: [],
    totals: null,
    fetching: false,
    fetched: false,
    lastUpdated: null,

    /**
     * `force` refetches even when the charts were already loaded, which is
     * what the toolbar refresh control uses to bypass the fetched-cache
     * guard.
     */
    fetchMonitoring: async (force = false) => {
        const { fetching, fetched } = get();

        if (fetching || (fetched && !force)) return;

        set({ fetching: true });

        try {
            const data = await getDashboardMonitoringService();

            set({
                approver: Boolean(data.approver),
                monitoring: data.monitoring ?? [],
                totals: data.totals ?? null,
                fetching: false,
                fetched: true,
                lastUpdated: Date.now(),
            });
        } catch (error) {
            logError(error, 'Failed to fetch dashboard monitoring');
            set({ fetching: false });
            throw error;
        }
    },
}));
