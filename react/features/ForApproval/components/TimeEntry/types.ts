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

export interface ApprovalTimeEntryRow {
    r_appNo?: string | number;
    r_id?: string | number;
    r_status?: string;
    r_decision?: string;
    r_remarks?: string | null;
    r_approverName?: string | null;
    r_approvedDate?: string | null;
    teAppNo: string | number;
    teID?: string | number;
    teName?: string;
    teAppDate?: string;
    teCosCenter?: string;
    costName?: string;
    department?: string;
    departmentName?: string;
    teType?: string;
    teTime?: string;
    teReason?: string;
    teDate?: string;
    teRemarks?: string | null;
    approverLocked?: number | string | null;
    enc_id?: string;
    enc_pay?: string;
    resourceId?: number;
    [key: string]: any;
}

export interface TimeEntryApprovalWizardRow {
    Stage?: string | null;
    approverName?: string | null;
    decision?: string | null;
    approvedDate?: string | null;
    remarks?: string | null;
    templateLineId?: number;
    class?: string | null;
}

export interface TimeEntryApprovalIndexResponse {
    pending_list: SPListResult<ApprovalTimeEntryRow>;
    status: SPListResult<DropdownOption>;
}

export interface TimeEntryApprovalHistoryFilter {
    df: string;
    dt: string;
    status: string;
}

export interface TimeEntryApprovalDetailsResponse {
    details: SPListResult<ApprovalTimeEntryRow>;
    wizard: SPListResult<TimeEntryApprovalWizardRow>;
}

export interface TimeEntryApprovalRespondPayload {
    id: string;
    val: '0' | '1';
    pint_mode: 0 | 1;
    remarks?: string;
}

export type TimeEntryApprovalStateStore = {
    pending: AsyncListState<ApprovalTimeEntryRow>;
    history: AsyncListState<ApprovalTimeEntryRow>;
    statusOptions: DropdownOption[];
    pendingUpdatedAt: number | null;
    historyUpdatedAt: number | null;
    details: TimeEntryApprovalDetailsResponse | null;
    fetchingDetails: boolean;
    updating: boolean;
    fetchPending: () => Promise<void>;
    fetchHistory: (filter: TimeEntryApprovalHistoryFilter) => Promise<void>;
    fetchStatusOptions: () => Promise<DropdownOption[]>;
    fetchDetails: (encId: string) => Promise<TimeEntryApprovalDetailsResponse>;
    respond: (payload: TimeEntryApprovalRespondPayload) => Promise<SPListResult<any>>;
};
