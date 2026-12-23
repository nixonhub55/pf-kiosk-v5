import { create } from 'zustand';

import { logError } from '@common/helpers';

import {
    getOfficialBusinessApprovalDetailsService,
    getOfficialBusinessApprovalHistoryService,
    getOfficialBusinessApprovalIndexService,
    getOfficialBusinessApprovalStatusOptionsService,
    respondOfficialBusinessApprovalService,
} from './services';
import type { OfficialBusinessApprovalStateStore } from './types';

const withResourceIds = <T extends object>(rows: T[] = []): (T & { resourceId: number })[] =>
    rows.map((row, index) => ({ ...row, resourceId: index + 1 }));

export const useOfficialBusinessApprovalStore = create<OfficialBusinessApprovalStateStore>((set, get) => ({
    pending: { data: [], fetching: false, fetched: false },
    history: { data: [], fetching: false, fetched: false },
    statusOptions: [],
    pendingUpdatedAt: null,
    historyUpdatedAt: null,
    details: null,
    fetchingDetails: false,
    updating: false,

    fetchPending: async () => {
        if (get().pending.fetching) return;

        set((s) => ({ pending: { ...s.pending, fetching: true } }));
        try {
            const data = await getOfficialBusinessApprovalIndexService();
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
            logError(error, 'Failed to fetch pending official business approvals');
            set((s) => ({ pending: { ...s.pending, fetching: false } }));
            throw error;
        }
    },

    fetchHistory: async (filter) => {
        if (get().history.fetching) return;

        set((s) => ({ history: { ...s.history, fetching: true } }));
        try {
            const data = await getOfficialBusinessApprovalHistoryService(filter);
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
            logError(error, 'Failed to fetch official business approval history');
            set((s) => ({ history: { ...s.history, fetching: false } }));
            throw error;
        }
    },

    fetchStatusOptions: async () => {
        try {
            const options = await getOfficialBusinessApprovalStatusOptionsService();
            set({ statusOptions: options });
            return options;
        } catch (error) {
            logError(error, 'Failed to fetch official business approval status options');
            throw error;
        }
    },

    fetchDetails: async (encId) => {
        set({ fetchingDetails: true, details: null });
        try {
            const data = await getOfficialBusinessApprovalDetailsService(encId);
            set({ details: data, fetchingDetails: false });
            return data;
        } catch (error) {
            logError(error, 'Failed to fetch official business application details');
            set({ fetchingDetails: false });
            throw error;
        }
    },

    respond: async (payload) => {
        set({ updating: true });
        try {
            return await respondOfficialBusinessApprovalService(payload);
        } catch (error) {
            logError(error, 'Failed to respond to official business application');
            throw error;
        } finally {
            set({ updating: false });
        }
    },
}));
