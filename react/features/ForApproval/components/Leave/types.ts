import type { AsyncListState } from '@shared/types';

// Shape returned by the legacy stored procedures (rows / num / msg).
export interface SPListResult<T> {
    rows: T[];
    num: number;
    msg: string;
}

export interface DropdownOption {
    val: string;
    txt: string;
}

export interface ApprovalLeaveRow {
    r_appNo?: string | number;
    r_id?: string | number;
    r_status?: string;
    r_decision?: string;
    r_remarks?: string | null;
    r_approverName?: string | null;
    r_approvedDate?: string | null;
    laAppNo: string | number;
    laID?: string | number;
    laName?: string;
    laAppDate?: string;
    costName?: string;
    department?: string;
    departmentName?: string;
    laType?: string;
    laBalance?: string;
    laTotalDays?: string | number;
    laReason?: string;
    laDateFrom?: string;
    laDateTo?: string;
    locationName?: string;
    approverLocked?: number | string | null;
    enc_id?: string;
    enc_pay?: string;
    resourceId?: number;
    [key: string]: any;
}

export interface LeaveApprovalWizardRow {
    Stage?: string | null;
    approverName?: string | null;
    decision?: string | null;
    approvedDate?: string | null;
    remarks?: string | null;
    templateLineId?: number;
    class?: string | null;
}

export interface LeaveApprovalIndexResponse {
    pending_list: SPListResult<ApprovalLeaveRow>;
    status: SPListResult<DropdownOption>;
}

export interface LeaveApprovalHistoryFilter {
    df: string;
    dt: string;
    status: string;
}

export interface LeaveScheduleRow {
    laLstDate?: string;
    laLstID?: string | number;
    laSched?: string;
    [key: string]: any;
}

export interface LeaveApprovalDetailsResponse {
    details: SPListResult<ApprovalLeaveRow>;
    wizard: SPListResult<LeaveApprovalWizardRow>;
    sched_list: SPListResult<LeaveScheduleRow>;
}

export interface LeaveApprovalRespondPayload {
    id: string;
    val: '0' | '1';
    pint_mode: 0 | 1;
    remarks?: string;
}

export type LeaveApprovalStateStore = {
    pending: AsyncListState<ApprovalLeaveRow>;
    history: AsyncListState<ApprovalLeaveRow>;
    statusOptions: DropdownOption[];
    pendingUpdatedAt: number | null;
    historyUpdatedAt: number | null;
    details: LeaveApprovalDetailsResponse | null;
    fetchingDetails: boolean;
    updating: boolean;
    fetchPending: () => Promise<void>;
    fetchHistory: (filter: LeaveApprovalHistoryFilter) => Promise<void>;
    fetchStatusOptions: () => Promise<DropdownOption[]>;
    fetchDetails: (encId: string) => Promise<LeaveApprovalDetailsResponse>;
    respond: (payload: LeaveApprovalRespondPayload) => Promise<SPListResult<any>>;
};
