import type { ApprovalWizardStep } from '@shared/components/common/ApprovalWizard';

import type { AsyncListState } from '@shared/types';

// Shape returned by the legacy stored procedures (rows / num / msg).
export interface SPListResult<T> {
    rows: T[];
    num: number;
    msg: string;
}

export interface OffsetApplication {
    r_appNo?: string | number;
    r_id?: string | number;
    r_status?: string;
    osAppNo: string | number;
    osAppDate?: string;
    osDate?: string;
    osDateFrom?: string;
    osDateTo?: string;
    osTimeFrom?: string;
    osTimeTo?: string;
    osReason?: string;
    osReference?: string;
    osID?: string | number;
    osName?: string;
    osCosCenter?: string;
    department?: string;
    location?: string;
    locationName?: string;
    osStatus?: string;
    enc_id?: string;
    resourceId?: number;
    [key: string]: any;
}

export interface DropdownOption {
    val: string;
    txt?: string;
}

export interface LocationOption {
    locationCode: string;
    locationName: string;
}

export interface OffsetUserDetails {
    identityid?: string | number;
    firstName?: string;
    middleName?: string;
    lastName?: string;
    costName?: string;
    departmentName?: string;
    [key: string]: any;
}

// Payroll-locked periods; `from`/`to` are d/m/Y strings (see Blade datepicker).
export interface LockedPeriod {
    from: string;
    to: string;
}

export interface OffsetRefListItem {
    date?: string;
    day?: string;
    biometricsIn?: string;
    biometricsOut?: string;
    [key: string]: any;
}

export interface OffsetFormData {
    wizard?: { rows: ApprovalWizardStep[] };
    app_details: SPListResult<OffsetApplication>;
    kiosklocked: SPListResult<LockedPeriod>;
    identityid: SPListResult<OffsetUserDetails>;
    locations: SPListResult<LocationOption>;
}

export interface OffsetIndexResponse {
    pending_list: SPListResult<OffsetApplication>;
    history: SPListResult<OffsetApplication>;
    status: SPListResult<DropdownOption>;
}

export interface OffsetHistoryFilter {
    df: string;
    dt: string;
    status: string;
}

export interface OffsetSubmitPayload {
    pint_mode: 0 | 1;
    r_osAppNo: string;
    r_osTimeFrom: string;
    r_osTimeTo: string;
    r_osDateFrom: string;
    r_osDateTo: string;
    r_osReason: string;
    r_Reference: string;
    r_location: string;
}

export interface OffsetFormValues {
    appIdEnc: string;
    osDateFrom: string | null;
    osDateTo: string | null;
    location: string;
    osTimeFrom: string;
    osTimeTo: string;
    reason: string;
    reference: string;
    verify: boolean;
}

export type OffsetStateStore = {
    pending: AsyncListState<OffsetApplication>;
    history: AsyncListState<OffsetApplication>;
    statusOptions: DropdownOption[];
    pendingUpdatedAt: number | null;
    historyUpdatedAt: number | null;
    formData: OffsetFormData | null;
    refList: OffsetRefListItem[];
    fetchingForm: boolean;
    fetchingRefList: boolean;
    updating: boolean;
    fetchPending: () => Promise<void>;
    fetchHistory: (filter: OffsetHistoryFilter) => Promise<void>;
    fetchStatusOptions: () => Promise<DropdownOption[]>;
    fetchForm: (appIdEnc: string) => Promise<OffsetFormData>;
    fetchRefList: () => Promise<OffsetRefListItem[]>;
    submitApplication: (payload: OffsetSubmitPayload) => Promise<SPListResult<any>>;
    cancelApplication: (encId: string) => Promise<SPListResult<any>>;
};
