import api from '@app/apiClient';

import { logError } from '@common/helpers';

import type {
    ProfileDetailsBundle,
    ProfileDetailsSavePayload,
    ProfilePayrollBundle,
    ProfileSaveResult,
} from '../types';

const baseUrl = '/api/profile';

export const getProfileDetailsService = async (): Promise<ProfileDetailsBundle> => {
    try {
        const response = await api.get<ProfileDetailsBundle>(`${baseUrl}/details`);
        return response.data;
    } catch (error) {
        logError(error, 'Error fetching profile details');
        throw error;
    }
};

export const getProfilePayrollService = async (): Promise<ProfilePayrollBundle> => {
    try {
        const response = await api.get<ProfilePayrollBundle>(`${baseUrl}/payroll`);
        return response.data;
    } catch (error) {
        logError(error, 'Error fetching profile payroll');
        throw error;
    }
};

export interface ProfileYtdResult {
    year: string;
    details: { rows: Record<string, any>[]; num: number; msg: string };
    summary: { rows: Record<string, any>[]; num: number; msg: string };
}

export const getProfileYtdService = async (year: string): Promise<ProfileYtdResult> => {
    try {
        const response = await api.get<ProfileYtdResult>(`${baseUrl}/payroll/ytd`, {
            params: { year },
        });
        return response.data;
    } catch (error) {
        logError(error, 'Error fetching YTD payroll');
        throw error;
    }
};

export interface FaceSaveResult {
    rows: any[];
    num: number;
    msg: string;
}

// Saved face templates and enrollment/clone the Blade sp_faceDetails
// modes (2 = fetch templates, 0 = save descriptors) for the session user.
export const getFaceTemplatesService = async (): Promise<FaceSaveResult> => {
    const response = await api.get<FaceSaveResult>(`${baseUrl}/face-recognition/templates`);
    return response.data;
};

export const saveFaceService = async (faceData: string, password: string): Promise<FaceSaveResult> => {
    const response = await api.post<FaceSaveResult>(`${baseUrl}/face-recognition/save`, { faceData, password });
    return response.data;
};

export const saveProfileDetailsService = async (payload: ProfileDetailsSavePayload): Promise<ProfileSaveResult> => {
    const response = await api.post<ProfileSaveResult>(`${baseUrl}/details/save`, payload);
    return response.data;
};

export const saveProfileContactsService = async (payload: {
    contacts: any[];
    deletedRows: any[];
}): Promise<ProfileSaveResult> => {
    const response = await api.post<ProfileSaveResult>(`${baseUrl}/contacts/save`, payload);
    return response.data;
};

export const saveProfileEducationService = async (payload: {
    educations: any[];
    deletedRows: any[];
}): Promise<ProfileSaveResult> => {
    const response = await api.post<ProfileSaveResult>(`${baseUrl}/education/save`, payload);
    return response.data;
};

export const saveProfileEmploymentService = async (payload: {
    employments: any[];
    deletedRows: any[];
}): Promise<ProfileSaveResult> => {
    const response = await api.post<ProfileSaveResult>(`${baseUrl}/employment/save`, payload);
    return response.data;
};

export const saveProfileTrainingService = async (payload: {
    trainings: any[];
    deletedRows: any[];
}): Promise<ProfileSaveResult> => {
    const response = await api.post<ProfileSaveResult>(`${baseUrl}/training/save`, payload);
    return response.data;
};

export const saveProfileHmoDependentsService = async (payload: {
    hmos: any[];
    deletedRows: any[];
}): Promise<ProfileSaveResult> => {
    const response = await api.post<ProfileSaveResult>(`${baseUrl}/hmo-dependents/save`, payload);
    return response.data;
};
