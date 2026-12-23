import api from '@app/apiClient';

import { logError } from '@common/helpers';

import type {
    DropdownOption,
    SPListResult,
    TimeAdjustmentApplication,
    TimeAdjustmentFormData,
    TimeAdjustmentHistoryFilter,
    TimeAdjustmentIndexResponse,
    TimeAdjustmentSubmitPayload,
} from '../types';

const baseUrl = '/api/applications/time-adjustment';

export const getTimeAdjustmentIndexService = async (): Promise<TimeAdjustmentIndexResponse> => {
    try {
        const response = await api.get<TimeAdjustmentIndexResponse>(baseUrl);
        return response.data;
    } catch (error) {
        logError(error, 'Error fetching time adjustment applications');
        throw error;
    }
};

export const getTimeAdjustmentHistoryService = async (
    filter: TimeAdjustmentHistoryFilter
): Promise<SPListResult<TimeAdjustmentApplication>> => {
    try {
        const response = await api.get<SPListResult<TimeAdjustmentApplication>>(`${baseUrl}/history`, {
            params: { ...filter },
        });
        return response.data;
    } catch (error) {
        logError(error, 'Error fetching time adjustment history');
        throw error;
    }
};

export const getTimeAdjustmentStatusOptionsService = async (): Promise<DropdownOption[]> => {
    try {
        const response = await api.get<SPListResult<DropdownOption>>(`${baseUrl}/status-options`);
        return response.data.rows ?? [];
    } catch (error) {
        logError(error, 'Error fetching time adjustment status options');
        throw error;
    }
};

export const getTimeAdjustmentFormService = async (appIdEnc: string): Promise<TimeAdjustmentFormData> => {
    try {
        const response = await api.get<TimeAdjustmentFormData>(`${baseUrl}/form`, {
            params: { app_id: appIdEnc },
        });
        return response.data;
    } catch (error) {
        logError(error, 'Error fetching time adjustment form data');
        throw error;
    }
};

export const submitTimeAdjustmentService = async (
    payload: TimeAdjustmentSubmitPayload
): Promise<SPListResult<any>> => {
    const response = await api.post<SPListResult<any>>(baseUrl, { ...payload });
    return response.data;
};

export const cancelTimeAdjustmentService = async (encId: string): Promise<SPListResult<any>> => {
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
