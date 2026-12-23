import api from '@app/apiClient';

import { logError } from '@common/helpers';

import type {
    DropdownOption,
    OffsetApprovalDetailsResponse,
    OffsetApprovalHistoryFilter,
    OffsetApprovalIndexResponse,
    OffsetApprovalRespondPayload,
    SPListResult,
} from '../types';

const baseUrl = '/api/for-approval/offset';

export const getOffsetApprovalIndexService = async (): Promise<OffsetApprovalIndexResponse> => {
    try {
        const response = await api.get<OffsetApprovalIndexResponse>(baseUrl);
        return response.data;
    } catch (error) {
        logError(error, 'Error fetching pending offset approvals');
        throw error;
    }
};

export const getOffsetApprovalHistoryService = async (
    filter: OffsetApprovalHistoryFilter
): Promise<SPListResult<any>> => {
    try {
        const response = await api.get<SPListResult<any>>(`${baseUrl}/history`, {
            params: { ...filter },
        });
        return response.data;
    } catch (error) {
        logError(error, 'Error fetching offset approval history');
        throw error;
    }
};

export const getOffsetApprovalStatusOptionsService = async (): Promise<DropdownOption[]> => {
    try {
        const response = await api.get<SPListResult<DropdownOption>>(`${baseUrl}/status-options`);
        return response.data.rows ?? [];
    } catch (error) {
        logError(error, 'Error fetching offset approval status options');
        throw error;
    }
};

export const getOffsetApprovalDetailsService = async (
    encId: string
): Promise<OffsetApprovalDetailsResponse> => {
    try {
        const response = await api.get<OffsetApprovalDetailsResponse>(`${baseUrl}/details`, {
            params: { id: encId },
        });
        return response.data;
    } catch (error) {
        logError(error, 'Error fetching offset application details');
        throw error;
    }
};

export const respondOffsetApprovalService = async (
    payload: OffsetApprovalRespondPayload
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
