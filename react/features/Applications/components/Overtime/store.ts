import { create } from 'zustand';

import { logError } from '@common/helpers';

import {
    cancelOvertimeService,
    getOvertimeFormService,
    getOvertimeHistoryService,
    getOvertimeIndexService,
    getOvertimeStatusOptionsService,
    submitOvertimeService,
} from './services';
import type { OvertimeStateStore } from './types';

const withResourceIds = <T extends object>(rows: T[] = []): (T & { resourceId: number })[] =>
    rows.map((row, index) => ({ ...row, resourceId: index + 1 }));

export const useOvertimeStore = create<OvertimeStateStore>((set, get) => ({
    pending: { data: [], fetching: false, fetched: false },
    history: { data: [], fetching: false, fetched: false },
    statusOptions: [],
    pendingUpdatedAt: null,
    historyUpdatedAt: null,
    formData: null,
    fetchingForm: false,
    updating: false,

    fetchPending: async () => {
        if (get().pending.fetching) return;

        set((s) => ({ pending: { ...s.pending, fetching: true } }));
        try {
            const data = await getOvertimeIndexService();
            set((s) => ({
                pending: {
                    ...s.pending,
                    data: withResourceIds(data.pending_list?.rows ?? []),
                    fetching: false,
                    fetched: true,
                },
                pendingUpdatedAt: Date.now(),
            }));
        } catch (error) {
            logError(error, 'Failed to fetch pending overtime applications');
            set((s) => ({ pending: { ...s.pending, fetching: false } }));
            throw error;
        }
    },

    fetchHistory: async (filter) => {
        if (get().history.fetching) return;

        set((s) => ({ history: { ...s.history, fetching: true } }));
        try {
            const data = await getOvertimeHistoryService(filter);
            set((s) => ({
                history: {
                    ...s.history,
                    data: withResourceIds(data.rows ?? []),
                    fetching: false,
                    fetched: true,
                },
                historyUpdatedAt: Date.now(),
            }));
        } catch (error) {
            logError(error, 'Failed to fetch overtime history');
            set((s) => ({ history: { ...s.history, fetching: false } }));
            throw error;
        }
    },

    fetchStatusOptions: async () => {
        try {
            const options = await getOvertimeStatusOptionsService();
            set({ statusOptions: options });
            return options;
        } catch (error) {
            logError(error, 'Failed to fetch overtime status options');
            throw error;
        }
    },

    fetchForm: async (appIdEnc) => {
        set({ fetchingForm: true });
        try {
            const data = await getOvertimeFormService(appIdEnc);
            set({ formData: data, fetchingForm: false });
            return data;
        } catch (error) {
            logError(error, 'Failed to fetch overtime form data');
            set({ fetchingForm: false });
            throw error;
        }
    },

    submitApplication: async (payload) => {
        set({ updating: true });
        try {
            const result = await submitOvertimeService(payload);
            if (payload.pint_mode === 1 && result.num === 0) {
                await get().fetchPending();
            }
            return result;
        } catch (error) {
            logError(error, 'Failed to submit overtime application');
            throw error;
        } finally {
            set({ updating: false });
        }
    },

    cancelApplication: async (encId) => {
        set({ updating: true });
        try {
            const result = await cancelOvertimeService(encId);
            if (result.num === 0) {
                await get().fetchPending();
            }
            return result;
        } catch (error) {
            logError(error, 'Failed to cancel overtime application');
            throw error;
        } finally {
            set({ updating: false });
        }
    },
}));
