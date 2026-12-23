import { create } from 'zustand';

import { logError } from '@common/helpers';

import {
    cancelOffsetService,
    getOffsetFormService,
    getOffsetHistoryService,
    getOffsetIndexService,
    getOffsetRefListService,
    getOffsetStatusOptionsService,
    submitOffsetService,
} from './services';
import type { OffsetStateStore } from './types';

const withResourceIds = <T extends object>(rows: T[] = []): (T & { resourceId: number })[] =>
    rows.map((row, index) => ({ ...row, resourceId: index + 1 }));

export const useOffsetStore = create<OffsetStateStore>((set, get) => ({
    pending: { data: [], fetching: false, fetched: false },
    history: { data: [], fetching: false, fetched: false },
    statusOptions: [],
    pendingUpdatedAt: null,
    historyUpdatedAt: null,
    formData: null,
    refList: [],
    fetchingForm: false,
    fetchingRefList: false,
    updating: false,

    fetchPending: async () => {
        if (get().pending.fetching) return;

        set((s) => ({ pending: { ...s.pending, fetching: true } }));
        try {
            const data = await getOffsetIndexService();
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
            logError(error, 'Failed to fetch pending offset applications');
            set((s) => ({ pending: { ...s.pending, fetching: false } }));
            throw error;
        }
    },

    fetchHistory: async (filter) => {
        if (get().history.fetching) return;

        set((s) => ({ history: { ...s.history, fetching: true } }));
        try {
            const data = await getOffsetHistoryService(filter);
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
            logError(error, 'Failed to fetch offset history');
            set((s) => ({ history: { ...s.history, fetching: false } }));
            throw error;
        }
    },

    fetchStatusOptions: async () => {
        try {
            const options = await getOffsetStatusOptionsService();
            set({ statusOptions: options });
            return options;
        } catch (error) {
            logError(error, 'Failed to fetch offset status options');
            throw error;
        }
    },

    fetchForm: async (appIdEnc) => {
        set({ fetchingForm: true });
        try {
            const data = await getOffsetFormService(appIdEnc);
            set({ formData: data, fetchingForm: false });
            return data;
        } catch (error) {
            logError(error, 'Failed to fetch offset form data');
            set({ fetchingForm: false });
            throw error;
        }
    },

    fetchRefList: async () => {
        set({ fetchingRefList: true });
        try {
            const rows = await getOffsetRefListService();
            set({ refList: rows, fetchingRefList: false });
            return rows;
        } catch (error) {
            logError(error, 'Failed to fetch offset reference list');
            set({ fetchingRefList: false });
            throw error;
        }
    },

    submitApplication: async (payload) => {
        set({ updating: true });
        try {
            const result = await submitOffsetService(payload);
            if (payload.pint_mode === 1 && result.num === 0) {
                await get().fetchPending();
            }
            return result;
        } catch (error) {
            logError(error, 'Failed to submit offset application');
            throw error;
        } finally {
            set({ updating: false });
        }
    },

    cancelApplication: async (encId) => {
        set({ updating: true });
        try {
            const result = await cancelOffsetService(encId);
            if (result.num === 0) {
                await get().fetchPending();
            }
            return result;
        } catch (error) {
            logError(error, 'Failed to cancel offset application');
            throw error;
        } finally {
            set({ updating: false });
        }
    },
}));
