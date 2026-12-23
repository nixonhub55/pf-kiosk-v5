import type { AsyncListState } from '@shared/types';

// Shape returned by the legacy stored procedures (rows / num / msg).
export interface SPListResult<T> {
    rows: T[];
    num: number;
    msg: string;
}

export interface AuthorityToDeductRow {
    appNo: number | string;
    formNo: string;
    versionNo?: string;
    identityId?: string;
    purpose?: string;
    effectiveDate?: string;
    totalAmount?: string | number;
    amountDeductedPerMonth?: string | number;
    amountDeductedPerPayroll?: string | number;
    lastDateofDeduction?: string;
    deductionCode?: string;
    terms?: string;
    agreement?: string;
    signatory1?: string;
    signatory2?: string;
    isAcknowledge?: string | null;
    dateCreated?: string;
    dateModified?: string | null;
    contractType?: string;
    remarks?: string;
    // Employee fields joined by sp_authority_to_deduct_get_details.
    code?: string | number;
    dateHired?: string;
    firstName?: string;
    middleName?: string;
    lastName?: string;
    departmentName?: string;
    positionName?: string;
    resourceId?: number;
}

export interface AuthorityToDeductIndexResponse {
    pending_list: SPListResult<AuthorityToDeductRow>;
    history: SPListResult<AuthorityToDeductRow>;
}

export interface AuthorityToDeductDetailsResponse {
    details: SPListResult<AuthorityToDeductRow>;
    company: SPListResult<{ companyName?: string }>;
}

export interface AuthorityToDeductActionPayload {
    formNo: string;
    appNo?: number | string;
}

export type AuthorityToDeductStateStore = {
    pending: AsyncListState<AuthorityToDeductRow>;
    history: AsyncListState<AuthorityToDeductRow>;
    details: AuthorityToDeductRow | null;
    companyName: string;
    fetchingDetails: boolean;
    updating: boolean;
    pendingUpdatedAt: number | null;
    historyUpdatedAt: number | null;
    fetchPending: () => Promise<void>;
    fetchHistory: () => Promise<void>;
    fetchDetails: (formNo: string) => Promise<AuthorityToDeductRow | null>;
    acknowledgeApplication: (payload: AuthorityToDeductActionPayload) => Promise<SPListResult<any>>;
    declineApplication: (formNo: string) => Promise<SPListResult<any>>;
};
