import type { ApprovalWizardStep } from '@shared/components/common/ApprovalWizard';

import type { AsyncListState } from '@shared/types';

// Shape returned by the legacy stored procedures (rows / num / msg).
export interface SPListResult<T> {
    rows: T[];
    num: number;
    msg: string;
}

export interface LeaveApplication {
    r_appNo?: string | number;
    r_id?: string | number;
    r_status?: string;
    r_decision?: string;
    laAppNo: string | number;
    laAppDate?: string;
    laName?: string;
    laID?: string | number;
    laDateFrom?: string;
    laDateTo?: string;
    laType?: string;
    laBalance?: string;
    laTotalDays?: string | number;
    laReason?: string;
    laStatus?: string;
    location?: string;
    locationName?: string;
    enc_id?: string;
    resourceId?: number;
    [key: string]: any;
}

export interface DropdownOption {
    val: string;
    txt?: string;
}

export interface LocationOption {
    locationCode: string;
    locationName: string;
}

export interface LeaveTypeOption {
    leaveCode: string;
    leaveName: string;
    [key: string]: any;
}

export interface Holiday {
    holidayDate: string;
    holidayName?: string;
    [key: string]: any;
}

export interface LeaveUserDetails {
    identityid?: string | number;
    firstName?: string;
    middleName?: string;
    lastName?: string;
    costName?: string;
    departmentName?: string;
    [key: string]: any;
}

// Payroll-locked periods; `from`/`to` are d/m/Y strings (see Blade datepicker).
export interface LockedPeriod {
    from: string;
    to: string;
}

// Existing per-day schedule row (sp_leave_get_request_list) for edit mode.
export interface LeaveScheduleRow {
    laLstDate?: string;
    laLstID?: string | number;
    laSched?: string;
    [key: string]: any;
}

export interface EmpScheduleDay {
    day?: string;
    [key: string]: any;
}

export interface LeaveFormData {
    can_cancel_approved?: boolean;
    wizard?: { rows: ApprovalWizardStep[] };
    holidays: SPListResult<Holiday>;
    item_detail: SPListResult<LeaveApplication>;
    kiosklocked: SPListResult<LockedPeriod>;
    leave_type: SPListResult<LeaveTypeOption>;
    user_details: SPListResult<LeaveUserDetails>;
    locations: SPListResult<LocationOption>;
    sched_list: SPListResult<LeaveScheduleRow>;
    sched_ddl: SPListResult<DropdownOption>;
}

export interface LeaveIndexResponse {
    pending_list: SPListResult<LeaveApplication>;
    history: SPListResult<LeaveApplication>;
    status: SPListResult<DropdownOption>;
    sched_list: SPListResult<DropdownOption>;
    holidays: SPListResult<Holiday>;
}

export interface LeaveHistoryFilter {
    df: string;
    dt: string;
    status: string;
}

export interface LeaveScheduleEntry {
    num: number;
    date: string;
    val: string;
}

export interface LeaveSubmitPayload {
    pint_mode: 0 | 1;
    id: string;
    laType: string;
    laBalace: string;
    location: string;
    from_date: string;
    to_date: string;
    reason: string;
    schedules: string;
}

export interface LeaveFormValues {
    appIdEnc: string;
    leaveType: string;
    balance: string;
    location: string;
    fromDate: string | null;
    toDate: string | null;
    reason: string;
    verify: boolean;
}

export type LeaveStateStore = {
    pending: AsyncListState<LeaveApplication>;
    history: AsyncListState<LeaveApplication>;
    statusOptions: DropdownOption[];
    formData: LeaveFormData | null;
    fetchingForm: boolean;
    updating: boolean;
    pendingUpdatedAt: number | null;
    historyUpdatedAt: number | null;
    fetchPending: () => Promise<void>;
    fetchHistory: (filter: LeaveHistoryFilter) => Promise<void>;
    fetchStatusOptions: () => Promise<DropdownOption[]>;
    fetchForm: (appIdEnc: string) => Promise<LeaveFormData>;
    submitApplication: (payload: LeaveSubmitPayload) => Promise<SPListResult<any>>;
    cancelApplication: (encId: string) => Promise<SPListResult<any>>;
};
