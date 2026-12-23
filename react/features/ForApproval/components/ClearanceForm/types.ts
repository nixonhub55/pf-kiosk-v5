import type { AsyncListState } from '@shared/types';

// Shape returned by the legacy stored procedures (rows / num / msg).
export interface SPListResult<T> {
    rows: T[];
    num: number;
    msg: string;
}

export interface ApprovalClearanceRow {
    cfAppNo: string | number;
    cfID?: string | number;
    Name?: string;
    name?: string;
    cfDateCreated?: string;
    cfApprovedDateTime?: string | null;
    cfRemarks?: string | null;
    cfStatus?: string;
    enc_id?: string;
    resourceId?: number;
    [key: string]: any;
}

export interface ApprovalClearanceDetailRow {
    departmentName?: string;
    cfClearanceItems?: string;
    cfRemarks?: string | null;
    cfStatus?: string;
    cfApproverName?: string | null;
    cfApprovedDateTime?: string | null;
    cfDateModified?: string | null;
    [key: string]: any;
}

export interface ClearanceFormApprovalIndexResponse {
    pending_list: SPListResult<ApprovalClearanceRow>;
}

export interface ClearanceFormApprovalDetailsResponse {
    details: SPListResult<ApprovalClearanceDetailRow>;
}

export interface ClearanceFormApprovalRespondPayload {
    id: string;
    cfId: string;
    clearance: { status: string; remarks: string }[];
}

export type ClearanceFormApprovalStateStore = {
    pending: AsyncListState<ApprovalClearanceRow>;
    history: AsyncListState<ApprovalClearanceRow>;
    pendingUpdatedAt: number | null;
    historyUpdatedAt: number | null;
    details: ClearanceFormApprovalDetailsResponse | null;
    fetchingDetails: boolean;
    updating: boolean;
    fetchPending: () => Promise<void>;
    fetchHistory: () => Promise<void>;
    fetchDetails: (encId: string, cfId: string) => Promise<ClearanceFormApprovalDetailsResponse>;
    respond: (payload: ClearanceFormApprovalRespondPayload) => Promise<SPListResult<any>>;
};
