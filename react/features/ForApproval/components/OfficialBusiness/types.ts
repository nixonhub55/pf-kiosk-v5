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

export interface ApprovalOfficialBusinessRow {
    r_appNo?: string | number;
    r_id?: string | number;
    r_status?: string;
    r_decision?: string;
    r_remarks?: string | null;
    r_approverName?: string | null;
    r_approvedDate?: string | null;
    obAppNo: string | number;
    obID?: string | number;
    obName?: string;
    obAppDate?: string;
    obCosCenter?: string;
    costName?: string;
    department?: string;
    departmentName?: string;
    obType?: string;
    obDateFrom?: string;
    obDateTo?: string;
    obDate?: string;
    obLocation?: string;
    locationName?: string;
    obReason?: string;
    approverLocked?: number | string | null;
    enc_id?: string;
    enc_pay?: string;
    resourceId?: number;
    [key: string]: any;
}

export interface OfficialBusinessApprovalWizardRow {
    Stage?: string | null;
    approverName?: string | null;
    decision?: string | null;
    approvedDate?: string | null;
    remarks?: string | null;
    templateLineId?: number;
    class?: string | null;
}

export interface OfficialBusinessApprovalIndexResponse {
    pending_list: SPListResult<ApprovalOfficialBusinessRow>;
    status: SPListResult<DropdownOption>;
}

export interface OfficialBusinessApprovalHistoryFilter {
    df: string;
    dt: string;
    status: string;
}

export interface OfficialBusinessDayRow {
    obLstAppNo?: string | number;
    obLstDate?: string;
    obLstTimeFrom?: string;
    obLstTimeTo?: string;
    obLstTotHours?: string;
    obLstID?: string | number;
    obLocation?: string;
    locationName?: string;
    [key: string]: any;
}

export interface OfficialBusinessApprovalDetailsResponse {
    details: SPListResult<ApprovalOfficialBusinessRow>;
    wizard: SPListResult<OfficialBusinessApprovalWizardRow>;
    officialbusinesslist: SPListResult<OfficialBusinessDayRow>;
}

export interface OfficialBusinessApprovalRespondPayload {
    id: string;
    val: '0' | '1';
    pint_mode: 0 | 1;
    remarks?: string;
}

export type OfficialBusinessApprovalStateStore = {
    pending: AsyncListState<ApprovalOfficialBusinessRow>;
    history: AsyncListState<ApprovalOfficialBusinessRow>;
    statusOptions: DropdownOption[];
    pendingUpdatedAt: number | null;
    historyUpdatedAt: number | null;
    details: OfficialBusinessApprovalDetailsResponse | null;
    fetchingDetails: boolean;
    updating: boolean;
    fetchPending: () => Promise<void>;
    fetchHistory: (filter: OfficialBusinessApprovalHistoryFilter) => Promise<void>;
    fetchStatusOptions: () => Promise<DropdownOption[]>;
    fetchDetails: (encId: string) => Promise<OfficialBusinessApprovalDetailsResponse>;
    respond: (payload: OfficialBusinessApprovalRespondPayload) => Promise<SPListResult<any>>;
};
