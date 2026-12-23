import type { ApprovalWizardStep } from '@shared/components/common/ApprovalWizard';

import type { AsyncListState } from '@shared/types';

// Shape returned by the legacy stored procedures (rows / num / msg).
export interface SPListResult<T> {
    rows: T[];
    num: number;
    msg: string;
}

export interface TimeEntryApplication {
    r_appNo?: string | number;
    r_id?: string | number;
    r_status?: string;
    teAppNo: string | number;
    teAppDate?: string;
    teDate?: string;
    teTime?: string;
    teType?: string;
    teReason?: string;
    teID?: string | number;
    teName?: string;
    teCosCenter?: string;
    department?: string;
    location?: string;
    locationName?: string;
    enc_id?: string;
    resourceId?: number;
    [key: string]: any;
}

export interface DropdownOption {
    val: string;
    txt: string;
}

export interface LocationOption {
    locationCode: string;
    locationName: string;
}

export interface TimeEntryUserDetails {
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

export interface TimeEntryFormData {
    wizard?: { rows: ApprovalWizardStep[] };
    selected_row: SPListResult<TimeEntryApplication>;
    user_details: SPListResult<TimeEntryUserDetails>;
    kiosklocked: SPListResult<LockedPeriod>;
    locations: SPListResult<LocationOption>;
    in_out: SPListResult<DropdownOption>;
}

export interface TimeEntryIndexResponse {
    pending_list: SPListResult<TimeEntryApplication>;
    history: SPListResult<TimeEntryApplication>;
    status: SPListResult<DropdownOption>;
}

export interface TimeEntryHistoryFilter {
    df: string;
    dt: string;
    status: string;
}

export interface TimeEntrySubmitPayload {
    pint_mode: 0 | 1;
    r_teAppNo: string;
    r_teDate: string;
    r_teType: string;
    r_teTime: string;
    r_location: string;
    r_teReason: string;
}

export interface TimeEntryFormValues {
    appIdEnc: string;
    teType: string;
    teTime: string;
    location: string;
    teDate: string | null;
    reason: string;
    verify: boolean;
}

export type TimeEntryStateStore = {
    pending: AsyncListState<TimeEntryApplication>;
    history: AsyncListState<TimeEntryApplication>;
    statusOptions: DropdownOption[];
    pendingUpdatedAt: number | null;
    historyUpdatedAt: number | null;
    formData: TimeEntryFormData | null;
    fetchingForm: boolean;
    updating: boolean;
    fetchPending: () => Promise<void>;
    fetchHistory: (filter: TimeEntryHistoryFilter) => Promise<void>;
    fetchStatusOptions: () => Promise<DropdownOption[]>;
    fetchForm: (appIdEnc: string) => Promise<TimeEntryFormData>;
    submitApplication: (payload: TimeEntrySubmitPayload) => Promise<SPListResult<any>>;
    cancelApplication: (encId: string) => Promise<SPListResult<any>>;
};
