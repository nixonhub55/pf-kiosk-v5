import api from '@app/apiClient';

import { logError } from '@common/helpers';

import type {
    DropdownOption,
    SPListResult,
    TimeAdjustmentApprovalDetailsResponse,
    TimeAdjustmentApprovalHistoryFilter,
    TimeAdjustmentApprovalIndexResponse,
    TimeAdjustmentApprovalRespondPayload,
} from '../types';

const baseUrl = '/api/for-approval/time-adjustment';

export const getTimeAdjustmentApprovalIndexService = async (): Promise<TimeAdjustmentApprovalIndexResponse> => {
    try {
        const response = await api.get<TimeAdjustmentApprovalIndexResponse>(baseUrl);
        return response.data;
    } catch (error) {
        logError(error, 'Error fetching pending time adjustment approvals');
        throw error;
    }
};

export const getTimeAdjustmentApprovalHistoryService = async (
    filter: TimeAdjustmentApprovalHistoryFilter
): Promise<SPListResult<any>> => {
    try {
        const response = await api.get<SPListResult<any>>(`${baseUrl}/history`, {
            params: { ...filter },
        });
        return response.data;
    } catch (error) {
        logError(error, 'Error fetching time adjustment approval history');
        throw error;
    }
};

export const getTimeAdjustmentApprovalStatusOptionsService = async (): Promise<DropdownOption[]> => {
    try {
        const response = await api.get<SPListResult<DropdownOption>>(`${baseUrl}/status-options`);
        return response.data.rows ?? [];
    } catch (error) {
        logError(error, 'Error fetching time adjustment approval status options');
        throw error;
    }
};

export const getTimeAdjustmentApprovalDetailsService = async (
    encId: string
): Promise<TimeAdjustmentApprovalDetailsResponse> => {
    try {
        const response = await api.get<TimeAdjustmentApprovalDetailsResponse>(`${baseUrl}/details`, {
            params: { id: encId },
        });
        return response.data;
    } catch (error) {
        logError(error, 'Error fetching time adjustment application details');
        throw error;
    }
};

export const respondTimeAdjustmentApprovalService = async (
    payload: TimeAdjustmentApprovalRespondPayload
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
