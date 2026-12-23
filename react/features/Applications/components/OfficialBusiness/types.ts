import type { ApprovalWizardStep } from '@shared/components/common/ApprovalWizard';

import type { AsyncListState } from '@shared/types';

// Shape returned by the legacy stored procedures (rows / num / msg).
export interface SPListResult<T> {
    rows: T[];
    num: number;
    msg: string;
}

export interface OfficialBusinessApplication {
    r_appNo?: string | number;
    r_id?: string | number;
    r_status?: string;
    obAppNo: string | number;
    obAppDate?: string;
    obType?: string;
    obReason?: string;
    obID?: string | number;
    obName?: string;
    obCosCenter?: string;
    department?: string;
    obDateFrom?: string;
    obDateTo?: string;
    obDate?: string;
    obLocation?: string;
    location?: string;
    locationName?: string;
    obStatus?: string;
    enc_id?: string;
    resourceId?: number;
    [key: string]: any;
}

// Existing per-day row (sp_ob_application_get_officialbusinesslist).
export interface OfficialBusinessDayRow {
    id?: string | number;
    obLstAppNo?: string | number;
    obLstDate?: string;
    obLstTimeFrom?: string;
    obLstTimeTo?: string;
    obLstTotHours?: string;
    obLstID?: string | number;
    obLocation?: string;
    location?: string;
    locationName?: string;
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

export interface OfficialBusinessUserDetails {
    identityid?: string | number;
    firstName?: string;
    middleName?: string;
    lastName?: string;
    costName?: string;
    departmentName?: string;
    location?: string;
    [key: string]: any;
}

// Payroll-locked periods; `from`/`to` are d/m/Y strings (see Blade datepicker).
export interface LockedPeriod {
    from: string;
    to: string;
}

export interface OfficialBusinessFormData {
    wizard?: { rows: ApprovalWizardStep[] };
    user_details: SPListResult<OfficialBusinessUserDetails>;
    selected_row: SPListResult<OfficialBusinessApplication>;
    officialbusinesslist: SPListResult<OfficialBusinessDayRow>;
    kiosklocked: SPListResult<LockedPeriod>;
    in_out: SPListResult<DropdownOption>;
    id: number | string;
    locations: SPListResult<LocationOption>;
}

export interface OfficialBusinessIndexResponse {
    pending_list: SPListResult<OfficialBusinessApplication>;
    history: SPListResult<OfficialBusinessApplication>;
    status: SPListResult<DropdownOption>;
}

export interface OfficialBusinessHistoryFilter {
    df: string;
    dt: string;
    status: string;
}

export interface OfficialBusinessDayEntry {
    date: string;
    location: string;
    locationName: string;
    timeFrom: string;
    timeTo: string;
    sourceId?: string | number;
    sourceAppNo?: string | number;
}

export interface OfficialBusinessSubmitPayload {
    pint_mode: 0 | 1;
    r_id: string;
    r_type: string;
    r_reason: string;
    r_inout_date: string;
    r_inout_time: string;
    r_inout_location: string;
    r_days_df: string;
    r_days_dt: string;
    json_schedules: string;
}

export interface OfficialBusinessFormValues {
    appIdEnc: string;
    obType: string;
    // In/Out mode
    inoutDate: string | null;
    inoutTime: string;
    inoutLocation: string;
    inoutLocationOthers: string;
    // Days mode
    daysFrom: string | null;
    daysTo: string | null;
    reason: string;
    verify: boolean;
}

export type OfficialBusinessStateStore = {
    pending: AsyncListState<OfficialBusinessApplication>;
    history: AsyncListState<OfficialBusinessApplication>;
    statusOptions: DropdownOption[];
    formData: OfficialBusinessFormData | null;
    fetchingForm: boolean;
    updating: boolean;
    pendingUpdatedAt: number | null;
    historyUpdatedAt: number | null;
    fetchPending: () => Promise<void>;
    fetchHistory: (filter: OfficialBusinessHistoryFilter) => Promise<void>;
    fetchStatusOptions: () => Promise<DropdownOption[]>;
    fetchForm: (appIdEnc: string) => Promise<OfficialBusinessFormData>;
    submitApplication: (payload: OfficialBusinessSubmitPayload) => Promise<SPListResult<any>>;
    cancelApplication: (encId: string) => Promise<SPListResult<any>>;
};
