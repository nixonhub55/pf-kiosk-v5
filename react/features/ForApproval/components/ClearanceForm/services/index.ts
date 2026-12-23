import api from '@app/apiClient';

import { logError } from '@common/helpers';

import type {
    ClearanceFormApprovalDetailsResponse,
    ClearanceFormApprovalIndexResponse,
    ClearanceFormApprovalRespondPayload,
    SPListResult,
} from '../types';

const baseUrl = '/api/for-approval/clearance-form';

export const getClearanceFormApprovalIndexService = async (): Promise<ClearanceFormApprovalIndexResponse> => {
    try {
        const response = await api.get<ClearanceFormApprovalIndexResponse>(baseUrl);
        return response.data;
    } catch (error) {
        logError(error, 'Error fetching pending clearance approvals');
        throw error;
    }
};

export const getClearanceFormApprovalHistoryService = async (): Promise<SPListResult<any>> => {
    try {
        const response = await api.get<SPListResult<any>>(`${baseUrl}/history`);
        return response.data;
    } catch (error) {
        logError(error, 'Error fetching clearance approval history');
        throw error;
    }
};

export const getClearanceFormApprovalDetailsService = async (
    encId: string,
    cfId: string
): Promise<ClearanceFormApprovalDetailsResponse> => {
    try {
        const response = await api.get<ClearanceFormApprovalDetailsResponse>(`${baseUrl}/details`, {
            params: { id: encId, cfid: cfId },
        });
        return response.data;
    } catch (error) {
        logError(error, 'Error fetching clearance application details');
        throw error;
    }
};

export const respondClearanceFormApprovalService = async (
    payload: ClearanceFormApprovalRespondPayload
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
