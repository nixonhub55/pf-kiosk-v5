import { lazy } from 'react';

import {
    IconBeach,
    IconBriefcase,
    IconCalendarEvent,
    IconCalendarRepeat,
    IconClock,
    IconClockEdit,
    IconClockPlus,
    IconClipboardCheck,
    IconListDetails,
    IconFileCertificate,
    IconReceiptRefund,
} from '@tabler/icons-react';

const AuthorityToDeductPage = lazy(() => import('@pages/app/applications/AuthorityToDeductPage'));
const HRDCertificatePage = lazy(() => import('@pages/app/applications/HRDCertificatePage'));
const LeavePage = lazy(() => import('@pages/app/applications/LeavePage'));
const OfficialBusinessPage = lazy(() => import('@pages/app/applications/OfficialBusinessPage'));
const OffsetPage = lazy(() => import('@pages/app/applications/OffsetPage'));
const OvertimePage = lazy(() => import('@pages/app/applications/OvertimePage'));
const ScheduleChangePage = lazy(() => import('@pages/app/applications/ScheduleChangePage'));
const TimeAdjustmentPage = lazy(() => import('@pages/app/applications/TimeAdjustmentPage'));
const TimeEntryPage = lazy(() => import('@pages/app/applications/TimeEntryPage'));

const AppraisalPage = lazy(() => import('@pages/app/applications/AppraisalPage'));
const EmployeeRecordsPage = lazy(() => import('@pages/app/applications/EmployeeRecordsPage'));

export const applicationRoutes = [
    {
        path: 'time-entry',
        handle: {
            label: 'Time Entry',
            icon: IconClock,
            sidebar: true,
            permission: 'applications.timeEntry',
        },
        element: <TimeEntryPage />,
    },

    {
        path: 'overtime',
        handle: {
            label: 'Overtime',
            icon: IconClockPlus,
            sidebar: true,
            permission: 'applications.overtime',
        },
        element: <OvertimePage />,
    },

    {
        path: 'offset',
        handle: {
            label: 'Offset',
            icon: IconCalendarRepeat,
            sidebar: true,
            permission: 'applications.offsetTime',
        },
        element: <OffsetPage />,
    },

    {
        path: 'leave',
        handle: {
            label: 'Leave',
            icon: IconBeach,
            sidebar: true,
            permission: 'applications.leave',
        },
        element: <LeavePage />,
    },

    {
        path: 'time-adjustment',
        handle: {
            label: 'Time Adjustment',
            icon: IconClockEdit,
            sidebar: true,
            permission: 'applications.timeAdjustment',
        },
        element: <TimeAdjustmentPage />,
    },

    {
        path: 'official-business',
        handle: {
            label: 'Official Business',
            icon: IconBriefcase,
            sidebar: true,
            permission: 'applications.officialBusiness',
        },
        element: <OfficialBusinessPage />,
    },

    {
        path: 'schedule-change',
        handle: {
            label: 'Schedule Change',
            icon: IconCalendarEvent,
            sidebar: true,
            permission: 'applications.scheduleChange',
        },
        element: <ScheduleChangePage />,
    },

    {
        path: 'hrd-certificate',
        handle: {
            label: 'HRD Certificate',
            icon: IconFileCertificate,
            sidebar: true,
            permission: 'applications.hrdCert',
        },
        element: <HRDCertificatePage />,
    },

    {
        path: 'authority-to-deduct',
        handle: {
            label: 'Authority to Deduct',
            icon: IconReceiptRefund,
            sidebar: true,
            permission: 'applications.authorityToDeduct',
        },
        element: <AuthorityToDeductPage />,
    },
    {
        path: 'clearance',
        handle: { label: 'My Clearance', icon: IconClipboardCheck, sidebar: true },
        element: <EmployeeRecordsPage section="clearance" />,
    },
    {
        path: 'appraisal',
        handle: { label: 'My Appraisals', icon: IconListDetails, sidebar: true },
        element: <AppraisalPage />,
    },
];
