/** Loan Overview widget row (sp_loan_overview). */
export interface DashboardLoan {
    deductionName: string;
    loanDate: string;
    loanAmount: string;
    interest: string;
    amount: string;
    dateEffective: string;
    dateEnd: string;
}

/** Posted DTR period option (sp_portal_get_posted_dtr_dates). */
export interface DashboardDtrPeriod {
    value: string;
    label: string;
}

/** Posted DTR view row; columns are defined by the Blade DTR table. */
export type DashboardDtrViewRow = Record<string, string | number | null>;

/** Add DTR type option (encrypted value, as in Blade's dropdown). */
export interface DashboardDtrTypeOption {
    value: string;
    label: string;
}

/** Biometrics Data log row (sp_portal_get_dtr_logs). */
export interface DashboardBiometricsLog {
    date: string;
    time: string;
    dtrType: string;
    biometricsId: string;
    machineID: string;
}

/** Current leave balance row (sp_portal_get_leave_balance). */
export interface DashboardLeaveBalance {
    leaveName: string;
    currentBalance: string;
}

/** Employee Biometrics Logs row (sp_employee_bio_logs). */
export interface DashboardEmployeeBiometricsLog {
    DATE: string;
    TIME: string;
    dtrtype: string;
    biometricsid: string;
    firstName: string;
    machineid: string;
}

/** Employee Schedule row (sp_get_employee_schedules). */
export interface DashboardEmployeeSchedule {
    day: string;
    employeeId: string;
    employeeName: string;
    scheduleName: string | null;
}

/** Year-to-date detail row (sp_emp_ytd_get_details). */
export interface DashboardYtdDetail {
    payrollPeriod: string;
    basicPay: number;
    netBasicPay: number;
    taxableEarnings: number;
    nonTaxableEarnings: number;
    grossPay: number;
    taxWitheld: number;
    sss: number;
    phic: number;
    hdmf: number;
    deductions: number;
    netPay: number;
    source: string;
}

/** Year-to-date totals row (sp_emp_ytd_get_summary). */
export interface DashboardYtdSummary {
    totalBasicPay: number;
    totalNetBasicPay: number;
    totalTaxableEarnings: number;
    totalNonTaxableEarnings: number;
    totalGrossPay: number;
    totalTaxWithheld: number;
    totalSSS: number;
    totalPHIC: number;
    totalHDMF: number;
    totalStatutory: number;
    totalDeduction: number;
    totalNetPay: number;
}

export interface DashboardYearToDateResponse {
    visible: boolean;
    years: string[];
    year: string;
    details: DashboardYtdDetail[];
    summary: DashboardYtdSummary | null;
}

/** Application Monitoring per Cut-Off pie counts for one application type. */
export interface DashboardMonitoringCounts {
    key: DashboardCardKey;
    approve: number;
    decline: number;
    pending: number;
    cancel: number;
}

/** Total received applications per type for the current cut-off. */
export interface DashboardMonitoringTotal {
    key: DashboardCardKey;
    count: number;
}

export interface DashboardMonitoringResponse {
    approver: boolean;
    monitoring: DashboardMonitoringCounts[];
    totals: DashboardMonitoringTotal[] | null;
}

export interface DashboardMonitoringState {
    approver: boolean;
    monitoring: DashboardMonitoringCounts[];
    totals: DashboardMonitoringTotal[] | null;
    fetching: boolean;
    fetched: boolean;
    /** Epoch ms of the last successful fetch. */
    lastUpdated: number | null;

    fetchMonitoring: (force?: boolean) => Promise<void>;
}

/** Application types shown on the dashboard cards (Blade dashboard order). */
export type DashboardCardKey =
    | 'overtime'
    | 'leave'
    | 'offset'
    | 'time-adjustment'
    | 'official-business'
    | 'time-entry'
    | 'schedule-change'
    | 'hrd-certificate';

export interface DashboardCardCount {
    key: DashboardCardKey;
    count: number;
}

export interface DashboardCardsResponse {
    approver: boolean;
    applications: DashboardCardCount[];
    approvals: DashboardCardCount[];
}

export interface DashboardCardsState {
    applications: DashboardCardCount[];
    approvals: DashboardCardCount[];
    approver: boolean;
    fetching: boolean;
    fetched: boolean;
    /** Epoch ms of the last successful fetch. */
    lastUpdated: number | null;

    fetchCards: (force?: boolean) => Promise<void>;
}

/**
 * One calendar event from sp_load_calendar_sched_advanced. `switch` is the
 * application type (0 Overtime, 1 Leave, 2 Time Adjustment, 3 Official
 * Business, 4 Offset, 5 Time Entry, 6 Schedule assignment, 101 Holiday).
 */
export interface DashboardScheduleEvent {
    appNo: string;
    encId: string;
    switch: number;
    appDoc: string;
    appStatus: string;
    date: string;
    color: string;
    title: string;
}

export interface DashboardScheduleResponse {
    visible: boolean;
    events: DashboardScheduleEvent[];
}

/** sp_application_info detail row for one calendar event (hist_details). */
export type DashboardEventDetails = Record<string, unknown> | null;

export interface DashboardScheduleState {
    visible: boolean;
    events: DashboardScheduleEvent[];
    fetching: boolean;
    fetched: boolean;
    /** Epoch ms of the last successful fetch. */
    lastUpdated: number | null;

    fetchEvents: (force?: boolean) => Promise<void>;
}

/** One unviewed announcement addressed to the employee. */
export interface DashboardAnnouncement {
    id: number;
    subject: string;
    fullname: string;
    timeAgo: string;
    datePosted: string;
}

export interface DashboardAnnouncementsResponse {
    visible: boolean;
    announcements: DashboardAnnouncement[];
}

/** Announcement body opened in the details modal (SP marks it viewed). */
export interface DashboardAnnouncementDetails {
    id: number;
    subject: string;
    content: string;
    datePosted: string;
}

export interface DashboardAnnouncementsState {
    visible: boolean;
    announcements: DashboardAnnouncement[];
    fetching: boolean;
    fetched: boolean;
    /** Epoch ms of the last successful fetch. */
    lastUpdated: number | null;

    fetchAnnouncements: (force?: boolean) => Promise<void>;
}
