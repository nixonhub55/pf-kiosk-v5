import type { ApprovalWizardStep } from '@shared/components/common/ApprovalWizard';

import type { AsyncListState } from '@shared/types';

// Shape returned by the legacy stored procedures (rows / num / msg).
export interface SPListResult<T> {
    rows: T[];
    num: number;
    msg: string;
}

export interface HrdCertificateApplication {
    r_appNo?: string | number;
    r_id?: string | number;
    r_status?: string;
    appNo: string | number;
    identityID?: string;
    name?: string;
    fullName?: string;
    costCenter?: string;
    costName?: string;
    department?: string;
    departmentName?: string;
    requestDate?: string;
    dateNeeded?: string;
    certOfemp?: string;
    creditCardApp?: string | number;
    creditCardAppBank?: string;
    visaApp?: string | number;
    visaAppCtry?: string;
    visaAppForWhose?: string;
    visaAppForWhoseOtherDetail?: string;
    visaAppKind?: string;
    visaAppKindOtherDetail?: string;
    loanApp?: string | number;
    loanAppInstitution?: string;
    idApp?: string | number;
    idAppHospital?: string;
    idAppHospRecipient?: string;
    otherPurpose?: string | number;
    otherPurposeDetail?: string;
    hdmf?: string | number;
    clearanceCert?: string | number;
    otherCert?: string | number;
    otherCertDetail?: string;
    enc_id?: string;
    resourceId?: number;
    [key: string]: any;
}

export interface DropdownOption {
    val: string;
    txt?: string;
}

export interface HrdCertificateUserDetails {
    identityid?: string | number;
    firstName?: string;
    middleName?: string;
    lastName?: string;
    costName?: string;
    departmentName?: string;
    FullName?: string;
    [key: string]: any;
}

export interface HrdCertificateFormData {
    hasCertificatePdf?: boolean;
    wizard?: { rows: ApprovalWizardStep[] };
    app_details: SPListResult<HrdCertificateApplication>;
    user_details: SPListResult<HrdCertificateUserDetails>;
    id: number | string;
}

export interface HrdCertificateIndexResponse {
    pending_list: SPListResult<HrdCertificateApplication>;
    history: SPListResult<HrdCertificateApplication>;
    status: SPListResult<DropdownOption>;
}

export interface HrdCertificateHistoryFilter {
    df: string;
    dt: string;
    status: string;
}

// Checkbox ids the stored procedure maps to stored labels
// (checkEWC -> COEwithCompensation, checkEmp -> fwaEmployee, ...).
export type CertificateType = 'checkEWC' | 'checkEWNC' | 'checkHDMF' | 'checkCC' | 'checkOC' | '';

export interface HrdCertificateSubmitPayload {
    pint_mode: 0 | 1;
    appNo: string;
    r_dateNeeded: string;
    r_certOfemp: string;
    r_creditCardApp: boolean;
    r_creditCardAppBank: string;
    r_visaApp: boolean;
    r_visaAppCtry: string;
    r_visaAppForWhose: string;
    r_visaAppForWhoseOtherDetail: string;
    r_visaAppKind: string;
    r_visaAppKindOtherDetail: string;
    r_loanApp: boolean;
    r_loanAppInstitution: string;
    r_idApp: boolean;
    r_idAppHospital: string;
    r_idAppHospRecipient: string;
    r_otherPurpose: boolean;
    r_otherPurposeDetail: string;
    r_clearanceCert: boolean;
    r_otherCert: boolean;
    r_otherCertDetail: string;
}

export interface HrdCertificateFormValues {
    appIdEnc: string;
    dateNeeded: string | null;
    certType: CertificateType;
    certOtherDetail: string;
    creditCard: boolean;
    creditCardBank: string;
    visa: boolean;
    visaCountry: string;
    visaForWhose: string;
    visaForWhoseOther: string;
    visaKind: string;
    visaKindOther: string;
    loan: boolean;
    loanInstitution: string;
    idApplication: boolean;
    idHospital: string;
    idRecipient: string;
    otherPurpose: boolean;
    otherPurposeDetail: string;
}

export type HrdCertificateStateStore = {
    pending: AsyncListState<HrdCertificateApplication>;
    history: AsyncListState<HrdCertificateApplication>;
    statusOptions: DropdownOption[];
    formData: HrdCertificateFormData | null;
    fetchingForm: boolean;
    updating: boolean;
    pendingUpdatedAt: number | null;
    historyUpdatedAt: number | null;
    fetchPending: () => Promise<void>;
    fetchHistory: (filter: HrdCertificateHistoryFilter) => Promise<void>;
    fetchStatusOptions: () => Promise<DropdownOption[]>;
    fetchForm: (appIdEnc: string) => Promise<HrdCertificateFormData>;
    submitApplication: (payload: HrdCertificateSubmitPayload) => Promise<SPListResult<any>>;
    cancelApplication: (encId: string) => Promise<SPListResult<any>>;
};
