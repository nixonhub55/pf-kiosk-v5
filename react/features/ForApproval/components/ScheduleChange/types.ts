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

export interface ApprovalScheduleChangeRow {
    r_appNo?: string | number;
    r_id?: string | number;
    r_status?: string;
    r_decision?: string;
    r_remarks?: string | null;
    r_approverName?: string | null;
    r_approvedDate?: string | null;
    scAppNo: string | number;
    scID?: string | number;
    scName?: string;
    scAppDate?: string;
    center?: string;
    costName?: string;
    department?: string;
    departmentName?: string;
    scPreviousSched?: string;
    scSchedule?: string;
    scPayrollPeriod?: string;
    scReason?: string;
    location?: string;
    approverLocked?: number | string | null;
    enc_id?: string;
    enc_pay?: string;
    resourceId?: number;
    [key: string]: any;
}

export interface ScheduleChangeApprovalWizardRow {
    Stage?: string | null;
    approverName?: string | null;
    decision?: string | null;
    approvedDate?: string | null;
    remarks?: string | null;
    templateLineId?: number;
    class?: string | null;
}

export interface ScheduleChangeApprovalIndexResponse {
    pending_list: SPListResult<ApprovalScheduleChangeRow>;
    status: SPListResult<DropdownOption>;
}

export interface ScheduleChangeApprovalHistoryFilter {
    df: string;
    dt: string;
    status: string;
}

export interface ScheduleChangeApprovalDetailsResponse {
    details: SPListResult<ApprovalScheduleChangeRow>;
    wizard: SPListResult<ScheduleChangeApprovalWizardRow>;
}

export interface ScheduleChangeApprovalRespondPayload {
    id: string;
    val: '0' | '1';
    pint_mode: 0 | 1;
    remarks?: string;
}

export type ScheduleChangeApprovalStateStore = {
    pending: AsyncListState<ApprovalScheduleChangeRow>;
    history: AsyncListState<ApprovalScheduleChangeRow>;
    statusOptions: DropdownOption[];
    pendingUpdatedAt: number | null;
    historyUpdatedAt: number | null;
    details: ScheduleChangeApprovalDetailsResponse | null;
    fetchingDetails: boolean;
    updating: boolean;
    fetchPending: () => Promise<void>;
    fetchHistory: (filter: ScheduleChangeApprovalHistoryFilter) => Promise<void>;
    fetchStatusOptions: () => Promise<DropdownOption[]>;
    fetchDetails: (encId: string) => Promise<ScheduleChangeApprovalDetailsResponse>;
    respond: (payload: ScheduleChangeApprovalRespondPayload) => Promise<SPListResult<any>>;
};
