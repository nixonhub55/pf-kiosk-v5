import api from '@app/apiClient';

import { logError } from '@common/helpers';

import type {
    DropdownOption,
    HrdCertificateApplication,
    HrdCertificateFormData,
    HrdCertificateHistoryFilter,
    HrdCertificateIndexResponse,
    HrdCertificateSubmitPayload,
    SPListResult,
} from '../types';

const baseUrl = '/api/applications/hrd-certificate';

export const getHrdCertificateIndexService = async (): Promise<HrdCertificateIndexResponse> => {
    try {
        const response = await api.get<HrdCertificateIndexResponse>(baseUrl);
        return response.data;
    } catch (error) {
        logError(error, 'Error fetching HRD certificate applications');
        throw error;
    }
};

export const getHrdCertificateHistoryService = async (
    filter: HrdCertificateHistoryFilter
): Promise<SPListResult<HrdCertificateApplication>> => {
    try {
        const response = await api.get<SPListResult<HrdCertificateApplication>>(`${baseUrl}/history`, {
            params: { ...filter },
        });
        return response.data;
    } catch (error) {
        logError(error, 'Error fetching HRD certificate history');
        throw error;
    }
};

export const getHrdCertificateStatusOptionsService = async (): Promise<DropdownOption[]> => {
    try {
        const response = await api.get<SPListResult<DropdownOption>>(`${baseUrl}/status-options`);
        return response.data.rows ?? [];
    } catch (error) {
        logError(error, 'Error fetching HRD certificate status options');
        throw error;
    }
};

export const getHrdCertificateFormService = async (appIdEnc: string): Promise<HrdCertificateFormData> => {
    try {
        const response = await api.get<HrdCertificateFormData>(`${baseUrl}/form`, {
            params: { app_id: appIdEnc },
        });
        return response.data;
    } catch (error) {
        logError(error, 'Error fetching HRD certificate form data');
        throw error;
    }
};

export const submitHrdCertificateService = async (
    payload: HrdCertificateSubmitPayload
): Promise<SPListResult<any>> => {
    const response = await api.post<SPListResult<any>>(baseUrl, { ...payload });
    return response.data;
};

export const cancelHrdCertificateService = async (encId: string): Promise<SPListResult<any>> => {
    const response = await api.delete<SPListResult<any>>(`${baseUrl}/${encodeURIComponent(encId)}`);
    return response.data;
};

export const parseSPErrorMessage = (result: SPListResult<any>): string => {
    if (!result?.msg) return 'Something went wrong. Please try again.';

    try {
        const parsed = JSON.parse(result.msg);
        return parsed?.msg ?? result.msg;
    } catch {
        return result.msg;
    }
};
