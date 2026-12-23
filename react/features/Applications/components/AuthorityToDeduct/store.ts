import { create } from 'zustand';

import { logError } from '@common/helpers';

import {
    acknowledgeAuthorityToDeductService,
    declineAuthorityToDeductService,
    getAuthorityToDeductDetailsService,
    getAuthorityToDeductIndexService,
} from './services';
import type { AuthorityToDeductStateStore } from './types';

const withResourceIds = <T extends object>(rows: T[] = []): (T & { resourceId: number })[] =>
    rows.map((row, index) => ({ ...row, resourceId: index + 1 }));

export const useAuthorityToDeductStore = create<AuthorityToDeductStateStore>((set, get) => ({
    pending: { data: [], fetching: false, fetched: false },
    history: { data: [], fetching: false, fetched: false },
    details: null,
    companyName: '',
    fetchingDetails: false,
    updating: false,
    pendingUpdatedAt: null,
    historyUpdatedAt: null,

    fetchPending: async () => {
        if (get().pending.fetching) return;

        set((s) => ({ pending: { ...s.pending, fetching: true } }));
        try {
            const data = await getAuthorityToDeductIndexService();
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
            logError(error, 'Failed to fetch pending Authority to Deduct applications');
            set((s) => ({ pending: { ...s.pending, fetching: false } }));
            throw error;
        }
    },

    fetchHistory: async () => {
        if (get().history.fetching) return;

        set((s) => ({ history: { ...s.history, fetching: true } }));
        try {
            const data = await getAuthorityToDeductIndexService();
            set((s) => ({
                history: {
                    ...s.history,
                    data: withResourceIds(data.history?.rows ?? []),
                    fetching: false,
                    fetched: true,
                },
                historyUpdatedAt: Date.now(),
            }));
        } catch (error) {
            logError(error, 'Failed to fetch Authority to Deduct history');
            set((s) => ({ history: { ...s.history, fetching: false } }));
            throw error;
        }
    },

    fetchDetails: async (formNo) => {
        // Clear the previous form so the modal never shows another row's data.
        set({ fetchingDetails: true, details: null, companyName: '' });
        try {
            const data = await getAuthorityToDeductDetailsService(formNo);
            const details = data.details?.rows?.[0] ?? null;
            set({
                details,
                companyName: data.company?.rows?.[0]?.companyName ?? '',
                fetchingDetails: false,
            });
            return details;
        } catch (error) {
            logError(error, 'Failed to fetch Authority to Deduct details');
            set({ fetchingDetails: false });
            throw error;
        }
    },

    acknowledgeApplication: async (payload) => {
        set({ updating: true });
        try {
            const result = await acknowledgeAuthorityToDeductService(payload);
            if (result.num === 0) {
                // Acknowledging enrolls the deduction and moves the form to
                // history (the table's ON UPDATE timestamp sets dateModified).
                await get().fetchPending();
                await get().fetchHistory();
            }
            return result;
        } catch (error) {
            logError(error, 'Failed to acknowledge Authority to Deduct application');
            throw error;
        } finally {
            set({ updating: false });
        }
    },

    declineApplication: async (formNo) => {
        set({ updating: true });
        try {
            const result = await declineAuthorityToDeductService(formNo);
            if (result.num === 0) {
                await get().fetchPending();
                await get().fetchHistory();
            }
            return result;
        } catch (error) {
            logError(error, 'Failed to decline Authority to Deduct application');
            throw error;
        } finally {
            set({ updating: false });
        }
    },
}));
