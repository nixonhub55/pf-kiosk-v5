import api from '@app/apiClient';

import { logError } from '@common/helpers';

import type {
    DropdownOption,
    ScheduleChangeApprovalDetailsResponse,
    ScheduleChangeApprovalHistoryFilter,
    ScheduleChangeApprovalIndexResponse,
    ScheduleChangeApprovalRespondPayload,
    SPListResult,
} from '../types';

const baseUrl = '/api/for-approval/schedule-change';

export const getScheduleChangeApprovalIndexService = async (): Promise<ScheduleChangeApprovalIndexResponse> => {
    try {
        const response = await api.get<ScheduleChangeApprovalIndexResponse>(baseUrl);
        return response.data;
    } catch (error) {
        logError(error, 'Error fetching pending schedule change approvals');
        throw error;
    }
};

export const getScheduleChangeApprovalHistoryService = async (
    filter: ScheduleChangeApprovalHistoryFilter
): Promise<SPListResult<any>> => {
    try {
        const response = await api.get<SPListResult<any>>(`${baseUrl}/history`, {
            params: { ...filter },
        });
        return response.data;
    } catch (error) {
        logError(error, 'Error fetching schedule change approval history');
        throw error;
    }
};

export const getScheduleChangeApprovalStatusOptionsService = async (): Promise<DropdownOption[]> => {
    try {
        const response = await api.get<SPListResult<DropdownOption>>(`${baseUrl}/status-options`);
        return response.data.rows ?? [];
    } catch (error) {
        logError(error, 'Error fetching schedule change approval status options');
        throw error;
    }
};

export const getScheduleChangeApprovalDetailsService = async (
    encId: string
): Promise<ScheduleChangeApprovalDetailsResponse> => {
    try {
        const response = await api.get<ScheduleChangeApprovalDetailsResponse>(`${baseUrl}/details`, {
            params: { id: encId },
        });
        return response.data;
    } catch (error) {
        logError(error, 'Error fetching schedule change application details');
        throw error;
    }
};

export const respondScheduleChangeApprovalService = async (
    payload: ScheduleChangeApprovalRespondPayload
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
