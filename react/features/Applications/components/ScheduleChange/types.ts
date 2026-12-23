import type { ApprovalWizardStep } from '@shared/components/common/ApprovalWizard';

import type { AsyncListState } from '@shared/types';

// Shape returned by the legacy stored procedures (rows / num / msg).
export interface SPListResult<T> {
    rows: T[];
    num: number;
    msg: string;
}

export interface ScheduleChangeApplication {
    r_appNo?: string | number;
    r_id?: string | number;
    r_status?: string;
    scAppNo: string | number;
    scAppDate?: string;
    scID?: string | number;
    scName?: string;
    center?: string;
    department?: string;
    scPreviousSched?: string;
    scSchedule?: string;
    scPayrollPeriod?: string;
    scReason?: string;
    scStatus?: string;
    location?: string;
    enc_id?: string;
    resourceId?: number;
    [key: string]: any;
}

export interface DropdownOption {
    val: string;
    txt?: string;
}

export interface ScheduleOption {
    scheduleCode: string;
    scheduleName: string;
    [key: string]: any;
}

export interface ScheduleChangeUserDetails {
    identityid?: string | number;
    firstName?: string;
    middleName?: string;
    lastName?: string;
    costName?: string;
    departmentName?: string;
    [key: string]: any;
}

export interface ScheduleChangeFormData {
    wizard?: { rows: ApprovalWizardStep[] };
    sched_details: SPListResult<ScheduleChangeApplication>;
    user_details: SPListResult<ScheduleChangeUserDetails>;
    schedules: SPListResult<ScheduleOption>;
    id: number | string;
    schedule_date?: string;
    request_token?: string;
}

export interface ScheduleChangeIndexResponse {
    pending_list: SPListResult<ScheduleChangeApplication>;
    history: SPListResult<ScheduleChangeApplication>;
    status: SPListResult<DropdownOption>;
}

export interface ScheduleChangeHistoryFilter {
    df: string;
    dt: string;
    status: string;
}

export interface ScheduleChangeSubmitPayload {
    pint_mode: 0 | 1;
    appNo: string;
    r_Day: string;
    r_scSchedule: string;
    r_scReason: string;
}

export interface ScheduleChangeFormValues {
    appIdEnc: string;
    scSchedule: string;
    reason: string;
    verify: boolean;
}

export type ScheduleChangeStateStore = {
    pending: AsyncListState<ScheduleChangeApplication>;
    history: AsyncListState<ScheduleChangeApplication>;
    statusOptions: DropdownOption[];
    formData: ScheduleChangeFormData | null;
    fetchingForm: boolean;
    updating: boolean;
    pendingUpdatedAt: number | null;
    historyUpdatedAt: number | null;
    fetchPending: () => Promise<void>;
    fetchHistory: (filter: ScheduleChangeHistoryFilter) => Promise<void>;
    fetchStatusOptions: () => Promise<DropdownOption[]>;
    fetchForm: (appIdEnc: string) => Promise<ScheduleChangeFormData>;
    submitApplication: (payload: ScheduleChangeSubmitPayload) => Promise<SPListResult<any>>;
    cancelApplication: (encId: string) => Promise<SPListResult<any>>;
};
