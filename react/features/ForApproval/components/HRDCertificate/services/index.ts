import api from '@app/apiClient';

import { logError } from '@common/helpers';

import type {
    DropdownOption,
    HrdCertificateApprovalDetailsResponse,
    HrdCertificateApprovalHistoryFilter,
    HrdCertificateApprovalIndexResponse,
    HrdCertificateApprovalRespondPayload,
    SPListResult,
} from '../types';

const baseUrl = '/api/for-approval/hrd-certificate';

export const getHrdCertificateApprovalIndexService = async (): Promise<HrdCertificateApprovalIndexResponse> => {
    try {
        const response = await api.get<HrdCertificateApprovalIndexResponse>(baseUrl);
        return response.data;
    } catch (error) {
        logError(error, 'Error fetching pending HRD certificate approvals');
        throw error;
    }
};

export const getHrdCertificateApprovalHistoryService = async (
    filter: HrdCertificateApprovalHistoryFilter
): Promise<SPListResult<any>> => {
    try {
        const response = await api.get<SPListResult<any>>(`${baseUrl}/history`, {
            params: { ...filter },
        });
        return response.data;
    } catch (error) {
        logError(error, 'Error fetching HRD certificate approval history');
        throw error;
    }
};

export const getHrdCertificateApprovalStatusOptionsService = async (): Promise<DropdownOption[]> => {
    try {
        const response = await api.get<SPListResult<DropdownOption>>(`${baseUrl}/status-options`);
        return response.data.rows ?? [];
    } catch (error) {
        logError(error, 'Error fetching HRD certificate approval status options');
        throw error;
    }
};

export const getHrdCertificateApprovalDetailsService = async (
    encId: string
): Promise<HrdCertificateApprovalDetailsResponse> => {
    try {
        const response = await api.get<HrdCertificateApprovalDetailsResponse>(`${baseUrl}/details`, {
            params: { id: encId },
        });
        return response.data;
    } catch (error) {
        logError(error, 'Error fetching HRD certificate application details');
        throw error;
    }
};

export const respondHrdCertificateApprovalService = async (
    payload: HrdCertificateApprovalRespondPayload
): Promise<SPListResult<any>> => {
    const { certificate, ...decision } = payload;
    let body: typeof decision | FormData = decision;
    if (certificate) {
        body = new FormData();
        Object.entries(decision).forEach(([key, value]) => {
            if (value !== undefined) (body as FormData).append(key, String(value));
        });
        body.append('certificate', certificate);
    }
    const response = await api.post<SPListResult<any>>(`${baseUrl}/respond`, body);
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
