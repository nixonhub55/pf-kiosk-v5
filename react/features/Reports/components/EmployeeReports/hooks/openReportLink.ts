import type { ReportLinkResponse } from '../types';

/**
 * Open the SSRS report returned by the API in a new tab.
 *
 * The blank window is opened synchronously (before the request) so browsers
 * do not treat it as an unsolicited popup; it is navigated once the report
 * link has been staged and, if the request fails, closed again.
 */
export const openReportLink = async (createLink: () => Promise<ReportLinkResponse>): Promise<void> => {
    const pendingWindow = window.open('', '_blank');

    try {
        const { url } = await createLink();

        if (pendingWindow) {
            pendingWindow.location.href = url;
        } else {
            window.open(url, '_blank');
        }
    } catch (error) {
        pendingWindow?.close();
        throw error;
    }
};
