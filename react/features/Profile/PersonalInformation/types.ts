import type { AsyncListState } from '@shared/types';

// Shape returned by the legacy stored procedures (rows / num / msg).
export interface SPListResult<T> {
    rows: T[];
    num: number;
    msg: string;
}

export interface ProfileInformationRow {
    identityId?: string | number;
    firstName?: string;
    middleName?: string;
    lastName?: string;
    suffix?: string;
    birthPlace?: string;
    birthdate?: string;
    age?: string | number;
    address?: string;
    address2?: string;
    address3?: string;
    citizenship?: string;
    religion?: string;
    gender?: string;
    civilStatus?: string;
    contactNo?: string;
    emailAddress?: string;
    batchId?: string;
    paymentType?: string;
    tinNo?: string;
    BankAccountNo?: string;
    sssNo?: string;
    pagibigNo?: string;
    hmoNo?: string;
    prcNo?: string;
    dateIssued?: string;
    dateExpired?: string;
    [key: string]: any;
}

export interface ProfileDetailsBundle {
    user_details: any[];
    my_profile_information: ProfileInformationRow[];
    emergencycontacts: any[];
    education: any[];
    employment: any[];
    training: any[];
    hmo: any[];
    payrollgroup: any[];
    hmoRange: any[];
}

export interface ProfilePayrollBundle {
    my_profile_payroll: any[];
    my_profile_payroll_previous: any[];
    my_profile_payroll_accoutability: any[];
    my_profile_payroll_loan: any[];
    my_profile_payroll_leave: any[];
    emp_ytd_tax_years: SPListResult<any>;
}

export interface ProfileDetailsSavePayload {
    firstName?: string;
    middleName?: string;
    lastName?: string;
    suffix?: string;
    birthPlace?: string;
    birthdate?: string;
    age?: string;
    address?: string;
    address2?: string;
    address3?: string;
    citizenship?: string;
    religion?: string;
    gender?: string;
    civilStatus?: string;
    contactNo?: string;
    emailAddress?: string;
    batchId?: string;
    paymentType?: string;
    tinNo?: string;
    BankAccountNo?: string;
    sssNo?: string;
    pagibigNo?: string;
    hmoNo?: string;
    prcNo?: string;
    dateIssued?: string;
    dateExpired?: string;
    [key: string]: any;
}

export interface ProfileSaveResult {
    status: number;
    message: string;
}

export type ProfileStateStore = {
    details: ProfileDetailsBundle | null;
    payroll: ProfilePayrollBundle | null;
    fetching: boolean;
    fetched: boolean;
    fetchingPayroll: boolean;
    payrollFetched: boolean;
    saving: boolean;
    fetchDetails: () => Promise<ProfileDetailsBundle>;
    fetchPayroll: () => Promise<ProfilePayrollBundle>;
    saveDetails: (payload: ProfileDetailsSavePayload) => Promise<ProfileSaveResult>;
    saveContacts: (payload: { contacts: any[]; deletedRows: any[] }) => Promise<ProfileSaveResult>;
    saveEducation: (payload: { educations: any[]; deletedRows: any[] }) => Promise<ProfileSaveResult>;
    saveEmployment: (payload: { employments: any[]; deletedRows: any[] }) => Promise<ProfileSaveResult>;
    saveTraining: (payload: { trainings: any[]; deletedRows: any[] }) => Promise<ProfileSaveResult>;
    saveHmoDependents: (payload: { hmos: any[]; deletedRows: any[] }) => Promise<ProfileSaveResult>;
};

export type { AsyncListState };
