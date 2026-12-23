import api from '@app/apiClient';

import { logError } from '@common/helpers';

import type {
    DropdownOption,
    OvertimeApprovalDetailsResponse,
    OvertimeApprovalHistoryFilter,
    OvertimeApprovalIndexResponse,
    OvertimeApprovalRespondPayload,
    SPListResult,
} from '../types';

const baseUrl = '/api/for-approval/overtime';

export const getOvertimeApprovalIndexService = async (): Promise<OvertimeApprovalIndexResponse> => {
    try {
        const response = await api.get<OvertimeApprovalIndexResponse>(baseUrl);
        return response.data;
    } catch (error) {
        logError(error, 'Error fetching pending overtime approvals');
        throw error;
    }
};

export const getOvertimeApprovalHistoryService = async (
    filter: OvertimeApprovalHistoryFilter
): Promise<SPListResult<any>> => {
    try {
        const response = await api.get<SPListResult<any>>(`${baseUrl}/history`, {
            params: { ...filter },
        });
        return response.data;
    } catch (error) {
        logError(error, 'Error fetching overtime approval history');
        throw error;
    }
};

export const getOvertimeApprovalStatusOptionsService = async (): Promise<DropdownOption[]> => {
    try {
        const response = await api.get<SPListResult<DropdownOption>>(`${baseUrl}/status-options`);
        return response.data.rows ?? [];
    } catch (error) {
        logError(error, 'Error fetching overtime approval status options');
        throw error;
    }
};

export const getOvertimeApprovalDetailsService = async (
    encId: string
): Promise<OvertimeApprovalDetailsResponse> => {
    try {
        const response = await api.get<OvertimeApprovalDetailsResponse>(`${baseUrl}/details`, {
            params: { id: encId },
        });
        return response.data;
    } catch (error) {
        logError(error, 'Error fetching overtime application details');
        throw error;
    }
};

export const respondOvertimeApprovalService = async (
    payload: OvertimeApprovalRespondPayload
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
