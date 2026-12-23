import HrClearancePage from '@pages/app/for-approval/HrClearancePage';
import AppraisalPage from '@pages/app/applications/AppraisalPage';
import HrisApprovalPage from '@pages/app/for-approval/HrisApprovalPage';
import { lazy } from 'react';

import {
    IconBeach,
    IconBriefcase,
    IconCalendarEvent,
    IconCalendarRepeat,
    IconClock,
    IconClockEdit,
    IconClockPlus,
    IconFileCertificate,
    IconFileCheck,
} from '@tabler/icons-react';

const ClearanceFormApprovalPage = lazy(() => import('@pages/app/for-approval/ClearanceFormApprovalPage'));
const HRDCertificatePage = lazy(() => import('@pages/app/for-approval/HRDCertificatePage'));
const LeavePage = lazy(() => import('@pages/app/for-approval/LeavePage'));
const OfficialBusinessPage = lazy(() => import('@pages/app/for-approval/OfficialBusinessPage'));
const OffsetPage = lazy(() => import('@pages/app/for-approval/OffsetPage'));
const OvertimePage = lazy(() => import('@pages/app/for-approval/OvertimePage'));
const ScheduleChangePage = lazy(() => import('@pages/app/for-approval/ScheduleChangePage'));
const TimeAdjustmentPage = lazy(() => import('@pages/app/for-approval/TimeAdjustmentPage'));
const TimeEntryPage = lazy(() => import('@pages/app/for-approval/TimeEntryPage'));

export const forApprovalRoutes = [
    {
        path: 'hris',
        handle: { label: 'HRIS Approvals', icon: IconFileCheck, sidebar: true, permission: 'forApproval.hris' },
        element: <HrisApprovalPage />,
    },
    {
        path: 'time-entry',
        handle: {
            label: 'Time Entry',
            icon: IconClock,
            sidebar: true,
            permission: 'forApproval.timeEntry',
        },
        element: <TimeEntryPage />,
    },

    {
        path: 'overtime',
        handle: {
            label: 'Overtime',
            icon: IconClockPlus,
            sidebar: true,
            permission: 'forApproval.overtime',
        },
        element: <OvertimePage />,
    },

    {
        path: 'offset',
        handle: {
            label: 'Offset',
            icon: IconCalendarRepeat,
            sidebar: true,
            permission: 'forApproval.offsetTime',
        },
        element: <OffsetPage />,
    },

    {
        path: 'leave',
        handle: {
            label: 'Leave',
            icon: IconBeach,
            sidebar: true,
            permission: 'forApproval.leave',
        },
        element: <LeavePage />,
    },

    {
        path: 'time-adjustment',
        handle: {
            label: 'Time Adjustment',
            icon: IconClockEdit,
            sidebar: true,
            permission: 'forApproval.timeAdjustment',
        },
        element: <TimeAdjustmentPage />,
    },

    {
        path: 'official-business',
        handle: {
            label: 'Official Business',
            icon: IconBriefcase,
            sidebar: true,
            permission: 'forApproval.officialBusiness',
        },
        element: <OfficialBusinessPage />,
    },

    {
        path: 'schedule-change',
        handle: {
            label: 'Schedule Change',
            icon: IconCalendarEvent,
            sidebar: true,
            permission: 'forApproval.scheduleChange',
        },
        element: <ScheduleChangePage />,
    },

    {
        path: 'hrd-certificate',
        handle: {
            label: 'HRD Certificate',
            icon: IconFileCertificate,
            sidebar: true,
            permission: 'forApproval.hrdCert',
        },
        element: <HRDCertificatePage />,
    },

    {
        path: 'hr-clearance',
        handle: { label: 'HR Clearance', icon: IconFileCheck, sidebar: true, permission: 'forApproval.hrClearance' },
        element: <HrClearancePage />,
    },
    {
        path: 'appraisals',
        handle: { label: 'Appraisals', icon: IconFileCheck, sidebar: true, permission: 'forApproval.appraisals' },
        element: <AppraisalPage reviewer />,
    },
    {
        path: 'clearance_form',
        handle: {
            label: 'Clearance Form',
            icon: IconFileCheck,
            sidebar: true,
        },
        element: <ClearanceFormApprovalPage />,
    },
];
