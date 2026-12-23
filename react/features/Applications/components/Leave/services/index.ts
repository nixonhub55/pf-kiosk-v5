import api from '@app/apiClient';

import { logError } from '@common/helpers';

import type {
    DropdownOption,
    EmpScheduleDay,
    LeaveApplication,
    LeaveFormData,
    LeaveHistoryFilter,
    LeaveIndexResponse,
    LeaveSubmitPayload,
    SPListResult,
} from '../types';

const baseUrl = '/api/applications/leave';

export const getLeaveIndexService = async (): Promise<LeaveIndexResponse> => {
    try {
        const response = await api.get<LeaveIndexResponse>(baseUrl);
        return response.data;
    } catch (error) {
        logError(error, 'Error fetching leave applications');
        throw error;
    }
};

export const getLeaveHistoryService = async (
    filter: LeaveHistoryFilter
): Promise<SPListResult<LeaveApplication>> => {
    try {
        const response = await api.get<SPListResult<LeaveApplication>>(`${baseUrl}/history`, {
            params: { ...filter },
        });
        return response.data;
    } catch (error) {
        logError(error, 'Error fetching leave history');
        throw error;
    }
};

export const getLeaveStatusOptionsService = async (): Promise<DropdownOption[]> => {
    try {
        const response = await api.get<SPListResult<DropdownOption>>(`${baseUrl}/status-options`);
        return response.data.rows ?? [];
    } catch (error) {
        logError(error, 'Error fetching leave status options');
        throw error;
    }
};

export const getLeaveFormService = async (appIdEnc: string): Promise<LeaveFormData> => {
    try {
        const response = await api.get<LeaveFormData>(`${baseUrl}/form`, {
            params: { app_id: appIdEnc },
        });
        return response.data;
    } catch (error) {
        logError(error, 'Error fetching leave form data');
        throw error;
    }
};

export const getLeaveBalanceService = async (leaveCode: string): Promise<string> => {
    try {
        const response = await api.get<SPListResult<any>>(`${baseUrl}/balance`, {
            params: { leaveCode },
        });
        const balance = response.data.rows?.[0]?.balance;
        return balance == null ? '' : String(balance);
    } catch (error) {
        logError(error, 'Error fetching leave balance');
        throw error;
    }
};

export const getEmpScheduleService = async (startDate: string, endDate: string): Promise<EmpScheduleDay[]> => {
    try {
        const response = await api.get<SPListResult<EmpScheduleDay>>(`${baseUrl}/emp-schedule`, {
            params: { startDate, endDate },
        });
        return response.data.rows ?? [];
    } catch (error) {
        logError(error, 'Error fetching employee schedule');
        throw error;
    }
};

export const submitLeaveService = async (payload: LeaveSubmitPayload): Promise<SPListResult<any>> => {
    const response = await api.post<SPListResult<any>>(baseUrl, { ...payload });
    return response.data;
};

export const cancelLeaveService = async (encId: string): Promise<SPListResult<any>> => {
    const response = await api.delete<SPListResult<any>>(`${baseUrl}/${encodeURIComponent(encId)}`);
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
