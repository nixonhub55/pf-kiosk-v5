import { create } from 'zustand';

import { logError } from '@common/helpers';

import {
    getClearanceFormApprovalDetailsService,
    getClearanceFormApprovalHistoryService,
    getClearanceFormApprovalIndexService,
    respondClearanceFormApprovalService,
} from './services';
import type { ClearanceFormApprovalStateStore } from './types';

const withResourceIds = <T extends object>(rows: T[] = []): (T & { resourceId: number })[] =>
    rows.map((row, index) => ({ ...row, resourceId: index + 1 }));

export const useClearanceFormApprovalStore = create<ClearanceFormApprovalStateStore>((set, get) => ({
    pending: { data: [], fetching: false, fetched: false },
    history: { data: [], fetching: false, fetched: false },
    pendingUpdatedAt: null,
    historyUpdatedAt: null,
    details: null,
    fetchingDetails: false,
    updating: false,

    fetchPending: async () => {
        if (get().pending.fetching) return;

        set((s) => ({ pending: { ...s.pending, fetching: true } }));
        try {
            const data = await getClearanceFormApprovalIndexService();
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
            logError(error, 'Failed to fetch pending clearance approvals');
            set((s) => ({ pending: { ...s.pending, fetching: false } }));
            throw error;
        }
    },

    fetchHistory: async () => {
        if (get().history.fetching) return;

        set((s) => ({ history: { ...s.history, fetching: true } }));
        try {
            const data = await getClearanceFormApprovalHistoryService();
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
            logError(error, 'Failed to fetch clearance approval history');
            set((s) => ({ history: { ...s.history, fetching: false } }));
            throw error;
        }
    },

    fetchDetails: async (encId, cfId) => {
        set({ fetchingDetails: true, details: null });
        try {
            const data = await getClearanceFormApprovalDetailsService(encId, cfId);
            set({ details: data, fetchingDetails: false });
            return data;
        } catch (error) {
            logError(error, 'Failed to fetch clearance application details');
            set({ fetchingDetails: false });
            throw error;
        }
    },

    respond: async (payload) => {
        set({ updating: true });
        try {
            return await respondClearanceFormApprovalService(payload);
        } catch (error) {
            logError(error, 'Failed to save clearance statuses');
            throw error;
        } finally {
            set({ updating: false });
        }
    },
}));
