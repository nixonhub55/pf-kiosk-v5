import api from '@app/apiClient';

import { logError } from '@common/helpers';

import type {
    Bir2316LinkPayload,
    PayslipLinkPayload,
    PayslipRecordRow,
    ReportLinkResponse,
    SignatoryRow,
    SPListResult,
    ThirteenthMonthPayslipRow,
    TwentyReportLinkPayload,
} from '../types';

const baseUrl = '/api/reports';

export const getPayslipRecordsService = async (df: string, dt: string): Promise<SPListResult<PayslipRecordRow>> => {
    try {
        const response = await api.get<SPListResult<PayslipRecordRow>>(`${baseUrl}/payslip-record`, {
            params: { df, dt },
        });
        return response.data;
    } catch (error) {
        logError(error, 'Error fetching payslip records');
        throw error;
    }
};

export const getThirteenthMonthPayslipService = async (
    df: string,
    dt: string
): Promise<SPListResult<ThirteenthMonthPayslipRow>> => {
    try {
        const response = await api.get<SPListResult<ThirteenthMonthPayslipRow>>(`${baseUrl}/13th-month-pay`, {
            params: { df, dt },
        });
        return response.data;
    } catch (error) {
        logError(error, 'Error fetching 13th month payslip records');
        throw error;
    }
};

export const getReportSignatoriesService = async (): Promise<SPListResult<SignatoryRow>> => {
    try {
        const response = await api.get<SPListResult<SignatoryRow>>(`${baseUrl}/signatories`);
        return response.data;
    } catch (error) {
        logError(error, 'Error fetching report signatories');
        throw error;
    }
};

export const createPayslipReportLinkService = async (
    payload: PayslipLinkPayload
): Promise<ReportLinkResponse> => {
    try {
        const response = await api.post<ReportLinkResponse>(`${baseUrl}/payslip-record/link`, {
            ...payload,
        });
        return response.data;
    } catch (error) {
        logError(error, 'Error generating the payslip report');
        throw error;
    }
};

export const createThirteenthMonthReportLinkService = async (
    payload: PayslipLinkPayload
): Promise<ReportLinkResponse> => {
    try {
        const response = await api.post<ReportLinkResponse>(`${baseUrl}/13th-month-pay/link`, {
            ...payload,
        });
        return response.data;
    } catch (error) {
        logError(error, 'Error generating the 13th month payslip report');
        throw error;
    }
};

export const createTwentyReportLinkService = async (
    payload: TwentyReportLinkPayload
): Promise<ReportLinkResponse> => {
    try {
        const response = await api.post<ReportLinkResponse>(`${baseUrl}/2307/link`, {
            ...payload,
        });
        return response.data;
    } catch (error) {
        logError(error, 'Error generating the 2307 report');
        throw error;
    }
};

export const createBir2316LinkService = async (payload: Bir2316LinkPayload): Promise<ReportLinkResponse> => {
    try {
        const response = await api.post<ReportLinkResponse>(`${baseUrl}/2316/link`, {
            ...payload,
        });
        return response.data;
    } catch (error) {
        logError(error, 'Error generating the BIR Form 2316');
        throw error;
    }
};

export const getReportApiErrorMessage = (error: any): string => {
    return (
        error?.response?.data?.message ??
        error?.response?.data?.errors?.[Object.keys(error?.response?.data?.errors ?? {})[0]]?.[0] ??
        'Something went wrong. Please try again.'
    );
};
