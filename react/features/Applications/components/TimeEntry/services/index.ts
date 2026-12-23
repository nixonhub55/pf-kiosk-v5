import api from '@app/apiClient';

import { logError } from '@common/helpers';

import type {
    DropdownOption,
    SPListResult,
    TimeEntryApplication,
    TimeEntryFormData,
    TimeEntryHistoryFilter,
    TimeEntryIndexResponse,
    TimeEntrySubmitPayload,
} from '../types';

const baseUrl = '/api/applications/time-entry';

export const getTimeEntryIndexService = async (): Promise<TimeEntryIndexResponse> => {
    try {
        const response = await api.get<TimeEntryIndexResponse>(baseUrl);
        return response.data;
    } catch (error) {
        logError(error, 'Error fetching time entry applications');
        throw error;
    }
};

export const getTimeEntryHistoryService = async (
    filter: TimeEntryHistoryFilter
): Promise<SPListResult<TimeEntryApplication>> => {
    try {
        const response = await api.get<SPListResult<TimeEntryApplication>>(`${baseUrl}/history`, {
            params: { ...filter },
        });
        return response.data;
    } catch (error) {
        logError(error, 'Error fetching time entry history');
        throw error;
    }
};

export const getTimeEntryStatusOptionsService = async (): Promise<DropdownOption[]> => {
    try {
        const response = await api.get<SPListResult<DropdownOption>>(`${baseUrl}/status-options`);
        return response.data.rows ?? [];
    } catch (error) {
        logError(error, 'Error fetching time entry status options');
        throw error;
    }
};

export const getTimeEntryFormService = async (appIdEnc: string): Promise<TimeEntryFormData> => {
    try {
        const response = await api.get<TimeEntryFormData>(`${baseUrl}/form`, {
            params: { app_id: appIdEnc },
        });
        return response.data;
    } catch (error) {
        logError(error, 'Error fetching time entry form data');
        throw error;
    }
};

export const submitTimeEntryService = async (
    payload: TimeEntrySubmitPayload
): Promise<SPListResult<any>> => {
    const response = await api.post<SPListResult<any>>(baseUrl, { ...payload });
    return response.data;
};

export const cancelTimeEntryService = async (encId: string): Promise<SPListResult<any>> => {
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
