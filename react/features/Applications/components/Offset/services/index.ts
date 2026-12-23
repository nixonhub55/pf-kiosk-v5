import api from '@app/apiClient';

import { logError } from '@common/helpers';

import type {
    DropdownOption,
    OffsetApplication,
    OffsetFormData,
    OffsetHistoryFilter,
    OffsetIndexResponse,
    OffsetRefListItem,
    OffsetSubmitPayload,
    SPListResult,
} from '../types';

const baseUrl = '/api/applications/offset';

export const getOffsetIndexService = async (): Promise<OffsetIndexResponse> => {
    try {
        const response = await api.get<OffsetIndexResponse>(baseUrl);
        return response.data;
    } catch (error) {
        logError(error, 'Error fetching offset applications');
        throw error;
    }
};

export const getOffsetHistoryService = async (
    filter: OffsetHistoryFilter
): Promise<SPListResult<OffsetApplication>> => {
    try {
        const response = await api.get<SPListResult<OffsetApplication>>(`${baseUrl}/history`, {
            params: { ...filter },
        });
        return response.data;
    } catch (error) {
        logError(error, 'Error fetching offset history');
        throw error;
    }
};

export const getOffsetStatusOptionsService = async (): Promise<DropdownOption[]> => {
    try {
        const response = await api.get<SPListResult<DropdownOption>>(`${baseUrl}/status-options`);
        return response.data.rows ?? [];
    } catch (error) {
        logError(error, 'Error fetching offset status options');
        throw error;
    }
};

export const getOffsetFormService = async (appIdEnc: string): Promise<OffsetFormData> => {
    try {
        const response = await api.get<OffsetFormData>(`${baseUrl}/form`, {
            params: { app_id: appIdEnc },
        });
        return response.data;
    } catch (error) {
        logError(error, 'Error fetching offset form data');
        throw error;
    }
};

export const getOffsetRefListService = async (): Promise<OffsetRefListItem[]> => {
    try {
        const response = await api.get<SPListResult<OffsetRefListItem>>(`${baseUrl}/ref-list`);
        return response.data.rows ?? [];
    } catch (error) {
        logError(error, 'Error fetching offset reference list');
        throw error;
    }
};

export const submitOffsetService = async (payload: OffsetSubmitPayload): Promise<SPListResult<any>> => {
    const response = await api.post<SPListResult<any>>(baseUrl, { ...payload });
    return response.data;
};

export const cancelOffsetService = async (encId: string): Promise<SPListResult<any>> => {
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
