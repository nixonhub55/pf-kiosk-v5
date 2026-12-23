import {
    IconBeach,
    IconBriefcase,
    IconCalendarEvent,
    IconCalendarRepeat,
    IconClock,
    IconClockEdit,
    IconClockPlus,
    IconFileCertificate,
} from '@tabler/icons-react';

import type { DashboardCardKey } from '@features/Dashboard/types';

export const monthOrder = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
];

type DashboardCardMeta = {
    label: string;
    icon: typeof IconClock;
    color: string;
    /** React route for the employee's own applications. */
    applicationPath: string;
    /** React route for the approver's queue. */
    approvalPath: string;
};

/**
 * Icon, colour and route for each dashboard card. The API returns only the
 * key and count; order comes from the API so it matches the Blade dashboard.
 *
 * Routes are absolute and include the `/user` app prefix (the router mounts
 * these pages under `/user`), so they resolve to a real page instead of the
 * NotFound route.
 */
export const dashboardCardMeta: Record<DashboardCardKey, DashboardCardMeta> = {
    overtime: {
        label: 'Overtime',
        icon: IconClockPlus,
        color: 'blue',
        applicationPath: '/user/applications/overtime',
        approvalPath: '/user/for-approval/overtime',
    },
    leave: {
        label: 'Leave',
        icon: IconBeach,
        color: 'teal',
        applicationPath: '/user/applications/leave',
        approvalPath: '/user/for-approval/leave',
    },
    offset: {
        label: 'Offset',
        icon: IconCalendarRepeat,
        color: 'violet',
        applicationPath: '/user/applications/offset',
        approvalPath: '/user/for-approval/offset',
    },
    'time-adjustment': {
        label: 'Time Adjustment',
        icon: IconClockEdit,
        color: 'orange',
        applicationPath: '/user/applications/time-adjustment',
        approvalPath: '/user/for-approval/time-adjustment',
    },
    'official-business': {
        label: 'Official Business',
        icon: IconBriefcase,
        color: 'cyan',
        applicationPath: '/user/applications/official-business',
        approvalPath: '/user/for-approval/official-business',
    },
    'time-entry': {
        label: 'Time Entry',
        icon: IconClock,
        color: 'indigo',
        applicationPath: '/user/applications/time-entry',
        approvalPath: '/user/for-approval/time-entry',
    },
    'schedule-change': {
        label: 'Schedule Change',
        icon: IconCalendarEvent,
        color: 'pink',
        applicationPath: '/user/applications/schedule-change',
        approvalPath: '/user/for-approval/schedule-change',
    },
    'hrd-certificate': {
        label: 'HRD Certificate',
        icon: IconFileCertificate,
        color: 'grape',
        applicationPath: '/user/applications/hrd-certificate',
        approvalPath: '/user/for-approval/hrd-certificate',
    },
};
