import type { ApprovalWizardStep } from '@shared/components/common/ApprovalWizard';

import type { AsyncListState } from '@shared/types';

// Shape returned by the legacy stored procedures (rows / num / msg).
export interface SPListResult<T> {
    rows: T[];
    num: number;
    msg: string;
}

export interface TimeAdjustmentApplication {
    r_appNo?: string | number;
    r_id?: string | number;
    r_status?: string;
    taAppNo: string | number;
    taAppDate?: string;
    taDate?: string;
    taTime?: string;
    taType?: string;
    taReason?: string;
    taRemarks?: string;
    taID?: string | number;
    taName?: string;
    taCosCenter?: string;
    department?: string;
    location?: string;
    locationName?: string;
    taStatus?: string;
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

export interface TimeAdjustmentUserDetails {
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

export interface DisabledDate {
    [key: string]: any;
}

export interface TimeAdjustmentFormData {
    wizard?: { rows: ApprovalWizardStep[] };
    disabled_array: SPListResult<DisabledDate>;
    in_out: SPListResult<DropdownOption>;
    locations: SPListResult<LocationOption>;
    id: number | string;
    kiosklocked: SPListResult<LockedPeriod>;
    selected_row: SPListResult<TimeAdjustmentApplication>;
    user_details: SPListResult<TimeAdjustmentUserDetails>;
}

export interface TimeAdjustmentIndexResponse {
    pending_list: SPListResult<TimeAdjustmentApplication>;
    history: SPListResult<TimeAdjustmentApplication>;
    status: SPListResult<DropdownOption>;
}

export interface TimeAdjustmentHistoryFilter {
    df: string;
    dt: string;
    status: string;
}

export interface TimeAdjustmentSubmitPayload {
    pint_mode: 0 | 1;
    r_id: string;
    r_date: string;
    r_location: string;
    r_type: string;
    r_time: string;
    r_reason: string;
}

export interface TimeAdjustmentFormValues {
    appIdEnc: string;
    taDate: string | null;
    taType: string;
    location: string;
    taTime: string;
    reason: string;
    verify: boolean;
}

export type TimeAdjustmentStateStore = {
    pending: AsyncListState<TimeAdjustmentApplication>;
    history: AsyncListState<TimeAdjustmentApplication>;
    statusOptions: DropdownOption[];
    formData: TimeAdjustmentFormData | null;
    fetchingForm: boolean;
    updating: boolean;
    pendingUpdatedAt: number | null;
    historyUpdatedAt: number | null;
    fetchPending: () => Promise<void>;
    fetchHistory: (filter: TimeAdjustmentHistoryFilter) => Promise<void>;
    fetchStatusOptions: () => Promise<DropdownOption[]>;
    fetchForm: (appIdEnc: string) => Promise<TimeAdjustmentFormData>;
    submitApplication: (payload: TimeAdjustmentSubmitPayload) => Promise<SPListResult<any>>;
    cancelApplication: (encId: string) => Promise<SPListResult<any>>;
};
