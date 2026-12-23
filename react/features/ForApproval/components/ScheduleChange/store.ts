import { create } from 'zustand';

import { logError } from '@common/helpers';

import {
    getScheduleChangeApprovalDetailsService,
    getScheduleChangeApprovalHistoryService,
    getScheduleChangeApprovalIndexService,
    getScheduleChangeApprovalStatusOptionsService,
    respondScheduleChangeApprovalService,
} from './services';
import type { ScheduleChangeApprovalStateStore } from './types';

const withResourceIds = <T extends object>(rows: T[] = []): (T & { resourceId: number })[] =>
    rows.map((row, index) => ({ ...row, resourceId: index + 1 }));

export const useScheduleChangeApprovalStore = create<ScheduleChangeApprovalStateStore>((set, get) => ({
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
            const data = await getScheduleChangeApprovalIndexService();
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
            logError(error, 'Failed to fetch pending schedule change approvals');
            set((s) => ({ pending: { ...s.pending, fetching: false } }));
            throw error;
        }
    },

    fetchHistory: async (filter) => {
        if (get().history.fetching) return;

        set((s) => ({ history: { ...s.history, fetching: true } }));
        try {
            const data = await getScheduleChangeApprovalHistoryService(filter);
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
            logError(error, 'Failed to fetch schedule change approval history');
            set((s) => ({ history: { ...s.history, fetching: false } }));
            throw error;
        }
    },

    fetchStatusOptions: async () => {
        try {
            const options = await getScheduleChangeApprovalStatusOptionsService();
            set({ statusOptions: options });
            return options;
        } catch (error) {
            logError(error, 'Failed to fetch schedule change approval status options');
            throw error;
        }
    },

    fetchDetails: async (encId) => {
        set({ fetchingDetails: true, details: null });
        try {
            const data = await getScheduleChangeApprovalDetailsService(encId);
            set({ details: data, fetchingDetails: false });
            return data;
        } catch (error) {
            logError(error, 'Failed to fetch schedule change application details');
            set({ fetchingDetails: false });
            throw error;
        }
    },

    respond: async (payload) => {
        set({ updating: true });
        try {
            return await respondScheduleChangeApprovalService(payload);
        } catch (error) {
            logError(error, 'Failed to respond to schedule change application');
            throw error;
        } finally {
            set({ updating: false });
        }
    },
}));
