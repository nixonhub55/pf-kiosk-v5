import { create } from 'zustand';

import { logError } from '@common/helpers';

import {
    cancelScheduleChangeService,
    getScheduleChangeFormService,
    getScheduleChangeHistoryService,
    getScheduleChangeIndexService,
    getScheduleChangeStatusOptionsService,
    submitScheduleChangeService,
} from './services';
import type { ScheduleChangeStateStore } from './types';

const withResourceIds = <T extends object>(rows: T[] = []): (T & { resourceId: number })[] =>
    rows.map((row, index) => ({ ...row, resourceId: index + 1 }));

export const useScheduleChangeStore = create<ScheduleChangeStateStore>((set, get) => ({
    pending: { data: [], fetching: false, fetched: false },
    history: { data: [], fetching: false, fetched: false },
    statusOptions: [],
    formData: null,
    fetchingForm: false,
    updating: false,
    pendingUpdatedAt: null,
    historyUpdatedAt: null,

    fetchPending: async () => {
        if (get().pending.fetching) return;

        set((s) => ({ pending: { ...s.pending, fetching: true } }));
        try {
            const data = await getScheduleChangeIndexService();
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
            logError(error, 'Failed to fetch pending schedule change applications');
            set((s) => ({ pending: { ...s.pending, fetching: false } }));
            throw error;
        }
    },

    fetchHistory: async (filter) => {
        if (get().history.fetching) return;

        set((s) => ({ history: { ...s.history, fetching: true } }));
        try {
            const data = await getScheduleChangeHistoryService(filter);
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
            logError(error, 'Failed to fetch schedule change history');
            set((s) => ({ history: { ...s.history, fetching: false } }));
            throw error;
        }
    },

    fetchStatusOptions: async () => {
        try {
            const options = await getScheduleChangeStatusOptionsService();
            set({ statusOptions: options });
            return options;
        } catch (error) {
            logError(error, 'Failed to fetch schedule change status options');
            throw error;
        }
    },

    fetchForm: async (appIdEnc) => {
        set({ fetchingForm: true });
        try {
            const data = await getScheduleChangeFormService(appIdEnc);
            set({ formData: data, fetchingForm: false });
            return data;
        } catch (error) {
            logError(error, 'Failed to fetch schedule change form data');
            set({ fetchingForm: false });
            throw error;
        }
    },

    submitApplication: async (payload) => {
        set({ updating: true });
        try {
            const result = await submitScheduleChangeService(payload);
            if (payload.pint_mode === 1 && result.num === 0) {
                await get().fetchPending();
            }
            return result;
        } catch (error) {
            logError(error, 'Failed to submit schedule change application');
            throw error;
        } finally {
            set({ updating: false });
        }
    },

    cancelApplication: async (encId) => {
        set({ updating: true });
        try {
            const result = await cancelScheduleChangeService(encId);
            if (result.num === 0) {
                await get().fetchPending();
            }
            return result;
        } catch (error) {
            logError(error, 'Failed to cancel schedule change application');
            throw error;
        } finally {
            set({ updating: false });
        }
    },
}));
