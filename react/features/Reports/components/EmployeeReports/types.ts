// Shape returned by the legacy stored procedures (rows / num / msg).
export interface SPListResult<T> {
    rows: T[];
    num: number;
    msg: string;
}

export interface PayslipRecordRow {
    code: string;
    identityId?: string;
    payrollPeriod?: string;
    netPay?: string | number;
    costCenter?: string;
    department?: string;
    period?: string;
    payrollPeriodFrom?: string;
    payrollPeriodTo?: string;
    payrollPeriodPayDate?: string;
    [key: string]: any;
}

export interface ThirteenthMonthPayslipRow {
    code: string;
    identityId?: string;
    employeeName?: string;
    payoutdate?: string;
    net13thMonthPay?: string | number;
    payrollGroup?: string;
    [key: string]: any;
}

export interface SignatoryRow {
    signatoriesCode: string;
    signatoriesName: string;
    signatoriesPosition?: string;
    [key: string]: any;
}

export interface ReportLinkResponse {
    url: string;
}

export interface PayslipLinkPayload {
    code: string;
    password: string;
}

export interface TwentyReportLinkPayload {
    dateFrom: string;
    dateTo: string;
    signatory?: string;
}

export interface Bir2316LinkPayload {
    taxYear: string;
    signatory?: string;
}
