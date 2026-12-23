import api from '@app/apiClient';

import { logError } from '@common/helpers';

import type {
    DropdownOption,
    LeaveApprovalDetailsResponse,
    LeaveApprovalHistoryFilter,
    LeaveApprovalIndexResponse,
    LeaveApprovalRespondPayload,
    SPListResult,
} from '../types';

const baseUrl = '/api/for-approval/leave';

export const getLeaveApprovalIndexService = async (): Promise<LeaveApprovalIndexResponse> => {
    try {
        const response = await api.get<LeaveApprovalIndexResponse>(baseUrl);
        return response.data;
    } catch (error) {
        logError(error, 'Error fetching pending leave approvals');
        throw error;
    }
};

export const getLeaveApprovalHistoryService = async (
    filter: LeaveApprovalHistoryFilter
): Promise<SPListResult<any>> => {
    try {
        const response = await api.get<SPListResult<any>>(`${baseUrl}/history`, {
            params: { ...filter },
        });
        return response.data;
    } catch (error) {
        logError(error, 'Error fetching leave approval history');
        throw error;
    }
};

export const getLeaveApprovalStatusOptionsService = async (): Promise<DropdownOption[]> => {
    try {
        const response = await api.get<SPListResult<DropdownOption>>(`${baseUrl}/status-options`);
        return response.data.rows ?? [];
    } catch (error) {
        logError(error, 'Error fetching leave approval status options');
        throw error;
    }
};

export const getLeaveApprovalDetailsService = async (
    encId: string
): Promise<LeaveApprovalDetailsResponse> => {
    try {
        const response = await api.get<LeaveApprovalDetailsResponse>(`${baseUrl}/details`, {
            params: { id: encId },
        });
        return response.data;
    } catch (error) {
        logError(error, 'Error fetching leave application details');
        throw error;
    }
};

export const respondLeaveApprovalService = async (
    payload: LeaveApprovalRespondPayload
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
