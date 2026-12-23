import api from '@app/apiClient';

import { logError } from '@common/helpers';

import type {
    DropdownOption,
    OfficialBusinessApprovalDetailsResponse,
    OfficialBusinessApprovalHistoryFilter,
    OfficialBusinessApprovalIndexResponse,
    OfficialBusinessApprovalRespondPayload,
    SPListResult,
} from '../types';

const baseUrl = '/api/for-approval/official-business';

export const getOfficialBusinessApprovalIndexService = async (): Promise<OfficialBusinessApprovalIndexResponse> => {
    try {
        const response = await api.get<OfficialBusinessApprovalIndexResponse>(baseUrl);
        return response.data;
    } catch (error) {
        logError(error, 'Error fetching pending official business approvals');
        throw error;
    }
};

export const getOfficialBusinessApprovalHistoryService = async (
    filter: OfficialBusinessApprovalHistoryFilter
): Promise<SPListResult<any>> => {
    try {
        const response = await api.get<SPListResult<any>>(`${baseUrl}/history`, {
            params: { ...filter },
        });
        return response.data;
    } catch (error) {
        logError(error, 'Error fetching official business approval history');
        throw error;
    }
};

export const getOfficialBusinessApprovalStatusOptionsService = async (): Promise<DropdownOption[]> => {
    try {
        const response = await api.get<SPListResult<DropdownOption>>(`${baseUrl}/status-options`);
        return response.data.rows ?? [];
    } catch (error) {
        logError(error, 'Error fetching official business approval status options');
        throw error;
    }
};

export const getOfficialBusinessApprovalDetailsService = async (
    encId: string
): Promise<OfficialBusinessApprovalDetailsResponse> => {
    try {
        const response = await api.get<OfficialBusinessApprovalDetailsResponse>(`${baseUrl}/details`, {
            params: { id: encId },
        });
        return response.data;
    } catch (error) {
        logError(error, 'Error fetching official business application details');
        throw error;
    }
};

export const respondOfficialBusinessApprovalService = async (
    payload: OfficialBusinessApprovalRespondPayload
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
