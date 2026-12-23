import {
    IconClipboardCheck,
    IconLayoutDashboard,
    IconReport,
    IconUser,
    IconWallet,
} from '@tabler/icons-react';
import { Outlet } from 'react-router-dom';

import AnnouncementComposer from '@features/Dashboard/components/AnnouncementComposer';

import DashboardPage from '@pages/app/dashboard/DashboardPage';
import ProfilePage from '@pages/app/profile/ProfilePage';

import { applicationRoutes } from '@routes/application/application.routes';
import { forApprovalRoutes } from '@routes/application/for-approval.routes';
import { reportRoutes } from '@routes/report/report.routes';

import NotFound from '@shared/components/NotFound';
import { type AppRoute } from '@shared/types';

export const appRoutes: AppRoute[] = [
    {
        path: 'announcements/new',
        handle: { label: 'Create Announcement', sidebar: false, hideInSpotlight: true },
        element: <AnnouncementComposer />,
    },
    {
        path: 'dashboard',
        handle: {
            label: 'Dashboard',
            sidebar: true,
            icon: IconLayoutDashboard,
        },
        element: <DashboardPage />,
    },

    {
        path: 'profile',
        handle: {
            label: 'My Profile',
            sidebar: true,
            icon: IconUser,
        },
        element: <ProfilePage />,
    },

    {
        path: 'for-approval',
        handle: {
            label: 'For Approval',
            sidebar: true,
            permission: 'forApproval',
            icon: IconClipboardCheck,
            sidebarRoot: true,
            hideInSpotlight: true,
        },
        children: forApprovalRoutes,
    },

    {
        path: 'applications',
        handle: {
            label: 'Applications',
            sidebar: true,
            icon: IconReport,
            sidebarRoot: true,
            hideInSpotlight: true,
        },
        children: applicationRoutes,
    },

    {
        path: 'reports',
        handle: {
            label: 'Reports',
            sidebar: true,
            icon: IconWallet,
            sidebarRoot: true,
            hideInSpotlight: true,
        },
        element: <Outlet />,
        children: reportRoutes,
    },

    {
        path: '*',
        element: <NotFound />,
    },
];
