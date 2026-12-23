import api from '@app/apiClient';

import { logError } from '@common/helpers';

import type {
    DropdownOption,
    ScheduleChangeApplication,
    ScheduleChangeFormData,
    ScheduleChangeHistoryFilter,
    ScheduleChangeIndexResponse,
    ScheduleChangeSubmitPayload,
    SPListResult,
} from '../types';

const baseUrl = '/api/applications/schedule-change';

export const getScheduleChangeIndexService = async (): Promise<ScheduleChangeIndexResponse> => {
    try {
        const response = await api.get<ScheduleChangeIndexResponse>(baseUrl);
        return response.data;
    } catch (error) {
        logError(error, 'Error fetching schedule change applications');
        throw error;
    }
};

export const getScheduleChangeHistoryService = async (
    filter: ScheduleChangeHistoryFilter
): Promise<SPListResult<ScheduleChangeApplication>> => {
    try {
        const response = await api.get<SPListResult<ScheduleChangeApplication>>(`${baseUrl}/history`, {
            params: { ...filter },
        });
        return response.data;
    } catch (error) {
        logError(error, 'Error fetching schedule change history');
        throw error;
    }
};

export const getScheduleChangeStatusOptionsService = async (): Promise<DropdownOption[]> => {
    try {
        const response = await api.get<SPListResult<DropdownOption>>(`${baseUrl}/status-options`);
        return response.data.rows ?? [];
    } catch (error) {
        logError(error, 'Error fetching schedule change status options');
        throw error;
    }
};

export const getScheduleChangeFormService = async (appIdEnc: string, scheduleDate?: string): Promise<ScheduleChangeFormData> => {
    try {
        const response = await api.get<ScheduleChangeFormData>(`${baseUrl}/form`, {
            params: scheduleDate ? { schedule_date: scheduleDate } : { app_id: appIdEnc },
        });
        return response.data;
    } catch (error) {
        logError(error, 'Error fetching schedule change form data');
        throw error;
    }
};

export const submitScheduleChangeService = async (
    payload: ScheduleChangeSubmitPayload
): Promise<SPListResult<any>> => {
    const response = await api.post<SPListResult<any>>(baseUrl, { ...payload });
    return response.data;
};

export const cancelScheduleChangeService = async (encId: string): Promise<SPListResult<any>> => {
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
