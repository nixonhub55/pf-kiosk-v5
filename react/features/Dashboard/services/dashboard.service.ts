import api from '@app/apiClient';

import { logError } from '@common/helpers';

import type {
    DashboardAnnouncementDetails,
    DashboardAnnouncementsResponse,
    DashboardCardsResponse,
    DashboardEventDetails,
    DashboardMonitoringResponse,
    DashboardScheduleEvent,
    DashboardScheduleResponse,
    DashboardYearToDateResponse,
} from '@features/Dashboard/types';

import type { ApprovalWizardStep } from '@shared/components/common/ApprovalWizard';

/**
 * Application / For Approval card counts for the dashboard. Mirrors the Blade
 * dashboard rows; the endpoint also returns whether the employee approves, so
 * the For Approval section can stay hidden for non-approvers.
 */
export const getDashboardCardsService = async (): Promise<DashboardCardsResponse> => {

    try {
        const response = await api.get('/api/dashboard/cards');

        return response.data;
    } catch (error) {
        logError(error, 'Error fetching dashboard cards - getDashboardCardsService');
        throw error;
    }
};

/**
 * Schedule calendar events for the dashboard. Mirrors the Blade calendar,
 * which preloads every event from sp_load_calendar_sched_advanced; the
 * endpoint also reports whether the calendar widget is visible in the
 * employee's dashboard customization.
 */
export const getDashboardScheduleEventsService = async (): Promise<DashboardScheduleResponse> => {

    try {
        const response = await api.get('/api/dashboard/schedule-events');

        return response.data;
    } catch (error) {
        logError(error, 'Error fetching dashboard schedule events - getDashboardScheduleEventsService');
        throw error;
    }
};

/**
 * Details of one application event (Blade's hist_details modal): the
 * sp_application_info row for the event's encrypted application number.
 */
export const getDashboardScheduleEventDetailsService = async (
    event: Pick<DashboardScheduleEvent, 'encId' | 'switch'>
): Promise<{ details: DashboardEventDetails; steps: ApprovalWizardStep[] }> => {
    const payload = {
        encId: event.encId,
        switch: event.switch,
        };

    try {
        const response = await api.get('/api/dashboard/schedule-events/details', { params: payload });

        return { details: response.data?.details ?? null, steps: response.data?.wizard?.rows ?? [] };
    } catch (error) {
        logError(error, 'Error fetching dashboard schedule event details - getDashboardScheduleEventDetailsService');
        throw error;
    }
};

/**
 * Unviewed announcements for the dashboard widget. Mirrors the Blade
 * widget, which loads sp_portal_announcement's unviewed list; the endpoint
 * also reports whether the widget is visible in dashboard customization.
 */
export const getDashboardAnnouncementsService = async (): Promise<DashboardAnnouncementsResponse> => {

    try {
        const response = await api.get('/api/dashboard/announcements');

        return response.data;
    } catch (error) {
        logError(error, 'Error fetching dashboard announcements - getDashboardAnnouncementsService');
        throw error;
    }
};

/**
 * One announcement's HTML content for the details modal. Opening it marks
 * the announcement as viewed in the SP, as the Blade details page does.
 */
export const getDashboardAnnouncementDetailsService = async (
    id: number
): Promise<DashboardAnnouncementDetails | null> => {
    const payload = {
        id,
        };

    try {
        const response = await api.get('/api/dashboard/announcements/details', { params: payload });

        return response.data?.details ?? null;
    } catch (error) {
        logError(error, 'Error fetching dashboard announcement details - getDashboardAnnouncementDetailsService');
        throw error;
    }
};

/**
 * Application Monitoring per Cut-Off pies + totals bar for approvers.
 * Mirrors the Blade dashboard charts (sp_portal_get_all_approvals /
 * sp_portal_get_all_approvals_count), gated by dashboard customization.
 */
export const getDashboardMonitoringService = async (): Promise<DashboardMonitoringResponse> => {

    try {
        const response = await api.get('/api/dashboard/monitoring');

        return response.data;
    } catch (error) {
        logError(error, 'Error fetching dashboard monitoring - getDashboardMonitoringService');
        throw error;
    }
};

/**
 * Remaining Blade dashboard widgets (loan overview, DTR view, biometrics,
 * leave balances, employee logs/schedule, year-to-date). Each endpoint
 * reports `visible` from dashboard customization; hidden widgets return
 * no rows and render nothing.
 */
export const getLoanOverviewService = async (dateFrom = '', dateTo = '') => {
    const payload = {
        dateFrom,
        dateTo,
        };

    try {
        const response = await api.get('/api/dashboard/widgets/loan-overview', { params: payload });

        return response.data;
    } catch (error) {
        logError(error, 'Error fetching loan overview - getLoanOverviewService');
        throw error;
    }
};

export const getDtrViewService = async (payrollPeriodId?: string) => {
    const payload = {
        payrollPeriodId,
        };

    try {
        const response = await api.get('/api/dashboard/widgets/dtr-view', { params: payload });

        return response.data;
    } catch (error) {
        logError(error, 'Error fetching DTR view - getDtrViewService');
        throw error;
    }
};

export const getBiometricsDataService = async () => {

    try {
        const response = await api.get('/api/dashboard/widgets/biometrics-data');

        return response.data;
    } catch (error) {
        logError(error, 'Error fetching biometrics data - getBiometricsDataService');
        throw error;
    }
};

export const getLeaveBalancesService = async () => {

    try {
        const response = await api.get('/api/dashboard/widgets/leave-balances');

        return response.data;
    } catch (error) {
        logError(error, 'Error fetching leave balances - getLeaveBalancesService');
        throw error;
    }
};

export const getEmployeeBiometricsLogsService = async (dateFrom = '', dateTo = '') => {
    const payload = {
        dateFrom,
        dateTo,
        };

    try {
        const response = await api.get('/api/dashboard/widgets/employee-biometrics-logs', { params: payload });

        return response.data;
    } catch (error) {
        logError(error, 'Error fetching employee biometrics logs - getEmployeeBiometricsLogsService');
        throw error;
    }
};

export const getEmployeeScheduleService = async (dateFrom = '', dateTo = '') => {
    const payload = {
        dateFrom,
        dateTo,
        };

    try {
        const response = await api.get('/api/dashboard/widgets/employee-schedule', { params: payload });

        return response.data;
    } catch (error) {
        logError(error, 'Error fetching employee schedule - getEmployeeScheduleService');
        throw error;
    }
};

export const getYearToDateService = async (year?: string): Promise<DashboardYearToDateResponse> => {
    const payload = {
        year,
        };

    try {
        const response = await api.get('/api/dashboard/widgets/year-to-date', { params: payload });

        return response.data;
    } catch (error) {
        logError(error, 'Error fetching year to date - getYearToDateService');
        throw error;
    }
};

/**
 * Submit an online DTR entry (Blade call_ajax mode 19): pint_mode 0
 * validates, 1 inserts. Returns the SP result ({num, msg}).
 */
export const submitDtrService = async (pintMode: number, dtrType: string, geo: string) => {
    const payload = {
        dtrType,
        geo,
        pint_mode: pintMode,
        };

    try {
        const response = await api.post('/api/dashboard/widgets/biometrics-data/dtr', payload);

        return response.data;
    } catch (error) {
        logError(error, 'Error submitting DTR - submitDtrService');
        throw error;
    }
};

/** Visibility map for the dashboard widgets, used to build the widget tabs. */
export const getDashboardWidgetsVisibilityService = async (): Promise<Record<string, boolean>> => {

    try {
        const response = await api.get('/api/dashboard/widgets/visibility');

        return response.data?.visible ?? {};
    } catch (error) {
        logError(error, 'Error fetching dashboard widgets visibility - getDashboardWidgetsVisibilityService');
        throw error;
    }
};
