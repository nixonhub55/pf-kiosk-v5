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

export interface ApprovalHrdCertificateRow {
    r_appNo?: string | number;
    r_id?: string | number;
    r_status?: string;
    r_decision?: string;
    r_remarks?: string | null;
    r_approverName?: string | null;
    r_approvedDate?: string | null;
    appNo: string | number;
    identityID?: string | number;
    name?: string;
    requestDate?: string;
    costName?: string;
    department?: string;
    departmentName?: string;
    dateNeeded?: string;
    certOfemp?: string;
    creditCardApp?: string | number;
    creditCardAppBank?: string;
    visaApp?: string | number;
    visaAppCtry?: string;
    visaAppForWhose?: string;
    visaAppKind?: string;
    loanApp?: string | number;
    loanAppInstitution?: string;
    idApp?: string | number;
    idAppHospital?: string;
    otherPurpose?: string | number;
    otherPurposeDetail?: string;
    hdmf?: string | number;
    clearanceCert?: string | number;
    otherCert?: string | number;
    otherCertDetail?: string;
    approverLocked?: number | string | null;
    enc_id?: string;
    enc_pay?: string;
    resourceId?: number;
    [key: string]: any;
}

export interface HrdCertificateApprovalWizardRow {
    Stage?: string | null;
    approverName?: string | null;
    decision?: string | null;
    approvedDate?: string | null;
    remarks?: string | null;
    templateLineId?: number;
    class?: string | null;
}

export interface HrdCertificateApprovalIndexResponse {
    pending_list: SPListResult<ApprovalHrdCertificateRow>;
    status: SPListResult<DropdownOption>;
}

export interface HrdCertificateApprovalHistoryFilter {
    df: string;
    dt: string;
    status: string;
}

export interface HrdCertificateApprovalDetailsResponse {
    canAttachPdf?: boolean;
    hasPdf?: boolean;
    details: SPListResult<ApprovalHrdCertificateRow>;
    wizard: SPListResult<HrdCertificateApprovalWizardRow>;
}

export interface HrdCertificateApprovalRespondPayload {
    certificate?: File;
    id: string;
    val: '0' | '1';
    pint_mode: 0 | 1;
    remarks?: string;
}

export type HrdCertificateApprovalStateStore = {
    pending: AsyncListState<ApprovalHrdCertificateRow>;
    history: AsyncListState<ApprovalHrdCertificateRow>;
    statusOptions: DropdownOption[];
    pendingUpdatedAt: number | null;
    historyUpdatedAt: number | null;
    details: HrdCertificateApprovalDetailsResponse | null;
    fetchingDetails: boolean;
    updating: boolean;
    fetchPending: () => Promise<void>;
    fetchHistory: (filter: HrdCertificateApprovalHistoryFilter) => Promise<void>;
    fetchStatusOptions: () => Promise<DropdownOption[]>;
    fetchDetails: (encId: string) => Promise<HrdCertificateApprovalDetailsResponse>;
    respond: (payload: HrdCertificateApprovalRespondPayload) => Promise<SPListResult<any>>;
};
