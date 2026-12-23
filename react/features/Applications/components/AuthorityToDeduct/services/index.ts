import api from '@app/apiClient';

import { logError } from '@common/helpers';

import type {
    AuthorityToDeductActionPayload,
    AuthorityToDeductDetailsResponse,
    AuthorityToDeductIndexResponse,
    SPListResult,
} from '../types';

const baseUrl = '/api/applications/authority-to-deduct';

export const getAuthorityToDeductIndexService = async (): Promise<AuthorityToDeductIndexResponse> => {
    try {
        const response = await api.get<AuthorityToDeductIndexResponse>(baseUrl);
        return response.data;
    } catch (error) {
        logError(error, 'Error fetching Authority to Deduct applications');
        throw error;
    }
};

export const getAuthorityToDeductDetailsService = async (
    formNo: string
): Promise<AuthorityToDeductDetailsResponse> => {
    try {
        const response = await api.get<AuthorityToDeductDetailsResponse>(`${baseUrl}/details`, {
            params: { formNo },
        });
        return response.data;
    } catch (error) {
        logError(error, 'Error fetching Authority to Deduct details');
        throw error;
    }
};

export const acknowledgeAuthorityToDeductService = async (
    payload: AuthorityToDeductActionPayload
): Promise<SPListResult<any>> => {
    const response = await api.post<SPListResult<any>>(`${baseUrl}/acknowledge`, { ...payload });
    return response.data;
};

export const declineAuthorityToDeductService = async (formNo: string): Promise<SPListResult<any>> => {
    const response = await api.post<SPListResult<any>>(`${baseUrl}/decline`, { formNo });
    return response.data;
};
