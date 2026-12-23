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

export interface ApprovalOvertimeRow {
    r_appNo?: string | number;
    r_id?: string | number;
    r_status?: string;
    r_decision?: string;
    r_remarks?: string | null;
    r_approverName?: string | null;
    r_approvedDate?: string | null;
    otAppNo: string | number;
    otID?: string | number;
    otName?: string;
    otAppDate?: string;
    otCosCenter?: string;
    costName?: string;
    department?: string;
    departmentName?: string;
    otType?: string;
    otTimeFrom?: string;
    otTimeTo?: string;
    otTotHours?: string;
    otReason?: string;
    otDate?: string;
    approverLocked?: number | string | null;
    enc_id?: string;
    enc_pay?: string;
    resourceId?: number;
    [key: string]: any;
}

export interface OvertimeApprovalWizardRow {
    Stage?: string | null;
    approverName?: string | null;
    decision?: string | null;
    approvedDate?: string | null;
    remarks?: string | null;
    templateLineId?: number;
    class?: string | null;
}

export interface OvertimeApprovalIndexResponse {
    pending_list: SPListResult<ApprovalOvertimeRow>;
    status: SPListResult<DropdownOption>;
}

export interface OvertimeApprovalHistoryFilter {
    df: string;
    dt: string;
    status: string;
}

export interface OvertimeApprovalDetailsResponse {
    details: SPListResult<ApprovalOvertimeRow>;
    wizard: SPListResult<OvertimeApprovalWizardRow>;
}

export interface OvertimeApprovalRespondPayload {
    id: string;
    val: '0' | '1';
    pint_mode: 0 | 1;
    remarks?: string;
}

export type OvertimeApprovalStateStore = {
    pending: AsyncListState<ApprovalOvertimeRow>;
    history: AsyncListState<ApprovalOvertimeRow>;
    statusOptions: DropdownOption[];
    pendingUpdatedAt: number | null;
    historyUpdatedAt: number | null;
    details: OvertimeApprovalDetailsResponse | null;
    fetchingDetails: boolean;
    updating: boolean;
    fetchPending: () => Promise<void>;
    fetchHistory: (filter: OvertimeApprovalHistoryFilter) => Promise<void>;
    fetchStatusOptions: () => Promise<DropdownOption[]>;
    fetchDetails: (encId: string) => Promise<OvertimeApprovalDetailsResponse>;
    respond: (payload: OvertimeApprovalRespondPayload) => Promise<SPListResult<any>>;
};
