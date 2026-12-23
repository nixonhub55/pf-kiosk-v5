import api from '@app/apiClient';

import { logError } from '@common/helpers';

import type {
    DropdownOption,
    OvertimeApplication,
    OvertimeFormData,
    OvertimeHistoryFilter,
    OvertimeIndexResponse,
    OvertimeSubmitPayload,
    SPListResult,
} from '../types';

const baseUrl = '/api/applications/overtime';

export const getOvertimeIndexService = async (): Promise<OvertimeIndexResponse> => {
    try {
        const response = await api.get<OvertimeIndexResponse>(baseUrl);
        return response.data;
    } catch (error) {
        logError(error, 'Error fetching overtime applications');
        throw error;
    }
};

export const getOvertimeHistoryService = async (
    filter: OvertimeHistoryFilter
): Promise<SPListResult<OvertimeApplication>> => {
    try {
        const response = await api.get<SPListResult<OvertimeApplication>>(`${baseUrl}/history`, {
            params: { ...filter },
        });
        return response.data;
    } catch (error) {
        logError(error, 'Error fetching overtime history');
        throw error;
    }
};

export const getOvertimeStatusOptionsService = async (): Promise<DropdownOption[]> => {
    try {
        const response = await api.get<SPListResult<DropdownOption>>(`${baseUrl}/status-options`);
        return response.data.rows ?? [];
    } catch (error) {
        logError(error, 'Error fetching overtime status options');
        throw error;
    }
};

export const getOvertimeFormService = async (appIdEnc: string): Promise<OvertimeFormData> => {
    try {
        const response = await api.get<OvertimeFormData>(`${baseUrl}/form`, {
            params: { app_id: appIdEnc },
        });
        return response.data;
    } catch (error) {
        logError(error, 'Error fetching overtime form data');
        throw error;
    }
};

export const submitOvertimeService = async (payload: OvertimeSubmitPayload): Promise<SPListResult<any>> => {
    const response = await api.post<SPListResult<any>>(baseUrl, { ...payload });
    return response.data;
};

export const cancelOvertimeService = async (encId: string): Promise<SPListResult<any>> => {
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
