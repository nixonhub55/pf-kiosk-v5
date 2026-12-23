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

export interface ApprovalTimeAdjustmentRow {
    r_appNo?: string | number;
    r_id?: string | number;
    r_status?: string;
    r_decision?: string;
    r_remarks?: string | null;
    r_approverName?: string | null;
    r_approvedDate?: string | null;
    taAppNo: string | number;
    taID?: string | number;
    taName?: string;
    taAppDate?: string;
    taCosCenter?: string;
    costName?: string;
    department?: string;
    departmentName?: string;
    taType?: string;
    taTime?: string;
    taReason?: string;
    taDate?: string;
    teRemarks?: string | null;
    approverLocked?: number | string | null;
    enc_id?: string;
    enc_pay?: string;
    resourceId?: number;
    [key: string]: any;
}

export interface TimeAdjustmentApprovalWizardRow {
    Stage?: string | null;
    approverName?: string | null;
    decision?: string | null;
    approvedDate?: string | null;
    remarks?: string | null;
    templateLineId?: number;
    class?: string | null;
}

export interface TimeAdjustmentApprovalIndexResponse {
    pending_list: SPListResult<ApprovalTimeAdjustmentRow>;
    status: SPListResult<DropdownOption>;
}

export interface TimeAdjustmentApprovalHistoryFilter {
    df: string;
    dt: string;
    status: string;
}

export interface TimeAdjustmentApprovalDetailsResponse {
    details: SPListResult<ApprovalTimeAdjustmentRow>;
    wizard: SPListResult<TimeAdjustmentApprovalWizardRow>;
}

export interface TimeAdjustmentApprovalRespondPayload {
    id: string;
    val: '0' | '1';
    pint_mode: 0 | 1;
    remarks?: string;
}

export type TimeAdjustmentApprovalStateStore = {
    pending: AsyncListState<ApprovalTimeAdjustmentRow>;
    history: AsyncListState<ApprovalTimeAdjustmentRow>;
    statusOptions: DropdownOption[];
    pendingUpdatedAt: number | null;
    historyUpdatedAt: number | null;
    details: TimeAdjustmentApprovalDetailsResponse | null;
    fetchingDetails: boolean;
    updating: boolean;
    fetchPending: () => Promise<void>;
    fetchHistory: (filter: TimeAdjustmentApprovalHistoryFilter) => Promise<void>;
    fetchStatusOptions: () => Promise<DropdownOption[]>;
    fetchDetails: (encId: string) => Promise<TimeAdjustmentApprovalDetailsResponse>;
    respond: (payload: TimeAdjustmentApprovalRespondPayload) => Promise<SPListResult<any>>;
};
