import api from '@app/apiClient';

import { logError } from '@common/helpers';

import type {
    DropdownOption,
    SPListResult,
    TimeEntryApprovalDetailsResponse,
    TimeEntryApprovalHistoryFilter,
    TimeEntryApprovalIndexResponse,
    TimeEntryApprovalRespondPayload,
} from '../types';

const baseUrl = '/api/for-approval/time-entry';

export const getTimeEntryApprovalIndexService = async (): Promise<TimeEntryApprovalIndexResponse> => {
    try {
        const response = await api.get<TimeEntryApprovalIndexResponse>(baseUrl);
        return response.data;
    } catch (error) {
        logError(error, 'Error fetching pending time entry approvals');
        throw error;
    }
};

export const getTimeEntryApprovalHistoryService = async (
    filter: TimeEntryApprovalHistoryFilter
): Promise<SPListResult<any>> => {
    try {
        const response = await api.get<SPListResult<any>>(`${baseUrl}/history`, {
            params: { ...filter },
        });
        return response.data;
    } catch (error) {
        logError(error, 'Error fetching time entry approval history');
        throw error;
    }
};

export const getTimeEntryApprovalStatusOptionsService = async (): Promise<DropdownOption[]> => {
    try {
        const response = await api.get<SPListResult<DropdownOption>>(`${baseUrl}/status-options`);
        return response.data.rows ?? [];
    } catch (error) {
        logError(error, 'Error fetching time entry approval status options');
        throw error;
    }
};

export const getTimeEntryApprovalDetailsService = async (
    encId: string
): Promise<TimeEntryApprovalDetailsResponse> => {
    try {
        const response = await api.get<TimeEntryApprovalDetailsResponse>(`${baseUrl}/details`, {
            params: { id: encId },
        });
        return response.data;
    } catch (error) {
        logError(error, 'Error fetching time entry application details');
        throw error;
    }
};

export const respondTimeEntryApprovalService = async (
    payload: TimeEntryApprovalRespondPayload
): Promise<SPListResult<any>> => {
    const response = await api.post<SPListResult<any>>(`${baseUrl}/respond`, { ...payload });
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
