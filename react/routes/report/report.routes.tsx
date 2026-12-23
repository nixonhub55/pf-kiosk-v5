import { lazy } from 'react';

import { IconBuildingBank, IconClipboardText, IconMail, IconPercentage } from '@tabler/icons-react';

const Bir2307ReportPage = lazy(() => import('@pages/app/reports/Bir2307ReportPage'));
const Bir2316ReportPage = lazy(() => import('@pages/app/reports/Bir2316ReportPage'));
const PayslipRecordPage = lazy(() => import('@pages/app/reports/PayslipRecordPage'));
const ThirteenthMonthPayslipPage = lazy(() => import('@pages/app/reports/ThirteenthMonthPayslipPage'));

export const reportRoutes = [
    {
        path: 'payslip-record',
        handle: {
            label: 'Payslip Record',
            icon: IconBuildingBank,
            sidebar: true,
        },
        element: <PayslipRecordPage />,
    },

    {
        path: 'tmonth-payslip',
        handle: {
            label: '13th Month Payslip',
            icon: IconPercentage,
            sidebar: true,
        },
        element: <ThirteenthMonthPayslipPage />,
    },

    {
        path: '2307-report',
        handle: {
            label: '2307 Report',
            icon: IconMail,
            sidebar: true,
        },
        element: <Bir2307ReportPage />,
    },

    {
        path: 'bir-form-2316',
        handle: {
            label: 'BIR Form 2316',
            icon: IconClipboardText,
            sidebar: true,
        },
        element: <Bir2316ReportPage />,
    },
];
