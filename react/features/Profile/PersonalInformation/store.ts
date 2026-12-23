import { create } from 'zustand';

import { logError } from '@common/helpers';

import {
    getProfileDetailsService,
    getProfilePayrollService,
    saveProfileContactsService,
    saveProfileDetailsService,
    saveProfileEducationService,
    saveProfileEmploymentService,
    saveProfileHmoDependentsService,
    saveProfileTrainingService,
} from './services';
import type { ProfileStateStore } from './types';

export const useProfileStore = create<ProfileStateStore>((set, get) => ({
    details: null,
    payroll: null,
    fetching: false,
    fetched: false,
    fetchingPayroll: false,
    payrollFetched: false,
    saving: false,

    fetchDetails: async () => {
        if (get().fetching) return get().details as any;

        set({ fetching: true });
        try {
            const data = await getProfileDetailsService();
            set({ details: data, fetching: false, fetched: true });
            return data;
        } catch (error) {
            logError(error, 'Failed to fetch profile details');
            set({ fetching: false });
            throw error;
        }
    },

    fetchPayroll: async () => {
        if (get().fetchingPayroll) return get().payroll as any;

        set({ fetchingPayroll: true });
        try {
            const data = await getProfilePayrollService();
            set({ payroll: data, fetchingPayroll: false, payrollFetched: true });
            return data;
        } catch (error) {
            logError(error, 'Failed to fetch profile payroll');
            set({ fetchingPayroll: false });
            throw error;
        }
    },

    saveDetails: async (payload) => {
        set({ saving: true });
        try {
            return await saveProfileDetailsService(payload);
        } finally {
            set({ saving: false });
        }
    },

    saveContacts: async (payload) => {
        set({ saving: true });
        try {
            return await saveProfileContactsService(payload);
        } finally {
            set({ saving: false });
        }
    },

    saveEducation: async (payload) => {
        set({ saving: true });
        try {
            return await saveProfileEducationService(payload);
        } finally {
            set({ saving: false });
        }
    },

    saveEmployment: async (payload) => {
        set({ saving: true });
        try {
            return await saveProfileEmploymentService(payload);
        } finally {
            set({ saving: false });
        }
    },

    saveTraining: async (payload) => {
        set({ saving: true });
        try {
            return await saveProfileTrainingService(payload);
        } finally {
            set({ saving: false });
        }
    },

    saveHmoDependents: async (payload) => {
        set({ saving: true });
        try {
            return await saveProfileHmoDependentsService(payload);
        } finally {
            set({ saving: false });
        }
    },
}));
