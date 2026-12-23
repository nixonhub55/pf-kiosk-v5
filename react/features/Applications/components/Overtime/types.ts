import type { ApprovalWizardStep } from '@shared/components/common/ApprovalWizard';

import type { AsyncListState } from '@shared/types';

// Shape returned by the legacy stored procedures (rows / num / msg).
export interface SPListResult<T> {
    rows: T[];
    num: number;
    msg: string;
}

export interface OvertimeApplication {
    r_appNo?: string | number;
    r_id?: string | number;
    r_status?: string;
    otAppNo: string | number;
    otAppDate?: string;
    otReqDate?: string;
    otDate?: string;
    otFrDate?: string;
    otToDate?: string;
    otTimeFrom?: string;
    otTimeTo?: string;
    otBreak?: string;
    otTotHours?: string;
    otType?: string;
    otReason?: string;
    otID?: string | number;
    otName?: string;
    otCosCenter?: string;
    department?: string;
    location?: string;
    locationName?: string;
    otStatus?: string;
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

export interface OvertimeUserDetails {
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

export interface OvertimeFormData {
    wizard?: { rows: ApprovalWizardStep[] };
    overtime: SPListResult<OvertimeApplication>;
    ot_types: SPListResult<DropdownOption>;
    kiosklocked: SPListResult<LockedPeriod>;
    user_details: SPListResult<OvertimeUserDetails>;
    locations: SPListResult<LocationOption>;
}

export interface OvertimeIndexResponse {
    pending_list: SPListResult<OvertimeApplication>;
    history: SPListResult<OvertimeApplication>;
    status: SPListResult<DropdownOption>;
}

export interface OvertimeHistoryFilter {
    df: string;
    dt: string;
    status: string;
}

export interface OvertimeSubmitPayload {
    pint_mode: 0 | 1;
    otAppNo: string;
    ot_type: string;
    ot_location: string;
    ot_date: string;
    ot_from: string;
    ot_to: string;
    ot_tot_break: string;
    ot_time_from: string;
    ot_time_to: string;
    time_tot: string;
    Remarks: string;
}

export interface OvertimeFormValues {
    appIdEnc: string;
    otType: string;
    location: string;
    otDate: string | null;
    otFrom: string | null;
    otTo: string | null;
    otBreak: string;
    otTimeFrom: string;
    otTimeTo: string;
    reason: string;
    verify: boolean;
}

export type OvertimeStateStore = {
    pending: AsyncListState<OvertimeApplication>;
    history: AsyncListState<OvertimeApplication>;
    statusOptions: DropdownOption[];
    pendingUpdatedAt: number | null;
    historyUpdatedAt: number | null;
    formData: OvertimeFormData | null;
    fetchingForm: boolean;
    updating: boolean;
    fetchPending: () => Promise<void>;
    fetchHistory: (filter: OvertimeHistoryFilter) => Promise<void>;
    fetchStatusOptions: () => Promise<DropdownOption[]>;
    fetchForm: (appIdEnc: string) => Promise<OvertimeFormData>;
    submitApplication: (payload: OvertimeSubmitPayload) => Promise<SPListResult<any>>;
    cancelApplication: (encId: string) => Promise<SPListResult<any>>;
};
