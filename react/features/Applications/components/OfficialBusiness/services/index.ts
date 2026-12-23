import api from '@app/apiClient';

import { logError } from '@common/helpers';

import type {
    DropdownOption,
    OfficialBusinessApplication,
    OfficialBusinessFormData,
    OfficialBusinessHistoryFilter,
    OfficialBusinessIndexResponse,
    OfficialBusinessSubmitPayload,
    SPListResult,
} from '../types';

const baseUrl = '/api/applications/official-business';

export const getOfficialBusinessIndexService = async (): Promise<OfficialBusinessIndexResponse> => {
    try {
        const response = await api.get<OfficialBusinessIndexResponse>(baseUrl);
        return response.data;
    } catch (error) {
        logError(error, 'Error fetching official business applications');
        throw error;
    }
};

export const getOfficialBusinessHistoryService = async (
    filter: OfficialBusinessHistoryFilter
): Promise<SPListResult<OfficialBusinessApplication>> => {
    try {
        const response = await api.get<SPListResult<OfficialBusinessApplication>>(`${baseUrl}/history`, {
            params: { ...filter },
        });
        return response.data;
    } catch (error) {
        logError(error, 'Error fetching official business history');
        throw error;
    }
};

export const getOfficialBusinessStatusOptionsService = async (): Promise<DropdownOption[]> => {
    try {
        const response = await api.get<SPListResult<DropdownOption>>(`${baseUrl}/status-options`);
        return response.data.rows ?? [];
    } catch (error) {
        logError(error, 'Error fetching official business status options');
        throw error;
    }
};

export const getOfficialBusinessFormService = async (appIdEnc: string): Promise<OfficialBusinessFormData> => {
    try {
        const response = await api.get<OfficialBusinessFormData>(`${baseUrl}/form`, {
            params: { app_id: appIdEnc },
        });
        return response.data;
    } catch (error) {
        logError(error, 'Error fetching official business form data');
        throw error;
    }
};

export const submitOfficialBusinessService = async (
    payload: OfficialBusinessSubmitPayload
): Promise<SPListResult<any>> => {
    const response = await api.post<SPListResult<any>>(baseUrl, { ...payload });
    return response.data;
};

export const cancelOfficialBusinessService = async (encId: string): Promise<SPListResult<any>> => {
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
