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

export interface ApprovalOffsetRow {
    r_appNo?: string | number;
    r_id?: string | number;
    r_status?: string;
    r_decision?: string;
    r_remarks?: string | null;
    r_approverName?: string | null;
    r_approvedDate?: string | null;
    osAppNo: string | number;
    osID?: string | number;
    osName?: string;
    osAppDate?: string;
    osCosCenter?: string;
    costName?: string;
    department?: string;
    departmentName?: string;
    osDateFrom?: string;
    osDateTo?: string;
    osTimeFrom?: string;
    osTimeTo?: string;
    osReference?: string;
    locationName?: string;
    osReason?: string;
    osDate?: string;
    approverLocked?: number | string | null;
    enc_id?: string;
    enc_pay?: string;
    resourceId?: number;
    [key: string]: any;
}

export interface OffsetApprovalWizardRow {
    Stage?: string | null;
    approverName?: string | null;
    decision?: string | null;
    approvedDate?: string | null;
    remarks?: string | null;
    templateLineId?: number;
    class?: string | null;
}

export interface OffsetApprovalIndexResponse {
    pending_list: SPListResult<ApprovalOffsetRow>;
    status: SPListResult<DropdownOption>;
}

export interface OffsetApprovalHistoryFilter {
    df: string;
    dt: string;
    status: string;
}

export interface OffsetApprovalDetailsResponse {
    details: SPListResult<ApprovalOffsetRow>;
    wizard: SPListResult<OffsetApprovalWizardRow>;
}

export interface OffsetApprovalRespondPayload {
    id: string;
    val: '0' | '1';
    pint_mode: 0 | 1;
    remarks?: string;
}

export type OffsetApprovalStateStore = {
    pending: AsyncListState<ApprovalOffsetRow>;
    history: AsyncListState<ApprovalOffsetRow>;
    statusOptions: DropdownOption[];
    pendingUpdatedAt: number | null;
    historyUpdatedAt: number | null;
    details: OffsetApprovalDetailsResponse | null;
    fetchingDetails: boolean;
    updating: boolean;
    fetchPending: () => Promise<void>;
    fetchHistory: (filter: OffsetApprovalHistoryFilter) => Promise<void>;
    fetchStatusOptions: () => Promise<DropdownOption[]>;
    fetchDetails: (encId: string) => Promise<OffsetApprovalDetailsResponse>;
    respond: (payload: OffsetApprovalRespondPayload) => Promise<SPListResult<any>>;
};
