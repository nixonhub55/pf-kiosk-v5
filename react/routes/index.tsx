import { createBrowserRouter, redirect } from 'react-router-dom';

import { filterRoutes } from '@features/Auth/helpers';
import { useAuthStore } from '@features/Auth/store';
import type { Menus } from '@features/Auth/types';

import AppLayout from '@layouts/AppLayout';
import AuthLayout from '@layouts/AuthLayout';

import ForgotPasswordPage from '@pages/ForgotPasswordPage';
import LoginPage from '@pages/LoginPage';
import MfaPage from '@pages/MfaPage';
import NewPasswordPage from '@pages/NewPasswordPage';

import { appRoutes } from '@routes/app-routes';
import { mailTestRoute } from '@routes/mail-test.route';

// import NotFound from '@shared/components/NotFound';
import LoaderOverlay from '@shared/components/LoaderOverlay';
import RouteErrorBoundary from '@shared/components/RouteErrorBoundary';
import type { AppRoute } from '@shared/types';

export const waitForRehydration = async () => {
    const store = useAuthStore.getState();

    if (store.rehydrated) return;

    await new Promise((resolve) => {
        const unsub = useAuthStore.subscribe((state) => {
            if (state.rehydrated) {
                unsub();
                resolve(true);
            }
        });
    });
};

const requireAuth = async () => {
    await waitForRehydration();

    const { user } = useAuthStore.getState();
    if (!user) throw redirect('/login');

    return null;
};

const redirectIfLoggedIn = async () => {
    await waitForRehydration();

    const { user } = useAuthStore.getState();
    if (user) throw redirect('/user/dashboard');

    return null;
};

// for breadcrumbs
export const routes: AppRoute[] = [
    mailTestRoute,
    {
        path: '/',
        loader: async () => {
            const { user } = useAuthStore.getState();

            throw redirect(user ? '/user/dashboard' : '/login');
        },
    },
    {
        element: <AuthLayout />,
        children: [
            {
                path: 'login',
                element: <LoginPage />,
                loader: redirectIfLoggedIn,
            },
            {
                // Reached after login when the password is new/expired
                // (backend returns requires_password_change instead of a user).
                path: 'new-password',
                element: <NewPasswordPage />,
            },
            {
                // OTP verification after a successful password login when MFA
                // is active (backend returns requires_mfa + refno/email).
                path: 'login/mfa',
                element: <MfaPage />,
            },
            {
                // Self-service password recovery (mirrors Blade changePass).
                path: 'forgot-password',
                element: <ForgotPasswordPage />,
            },
        ],
    },
    {
        path: '/user',
        element: <AppLayout />,
        loader: requireAuth,
        HydrateFallback: LoaderOverlay,
        errorElement: <RouteErrorBoundary />,
        children: appRoutes,
    },
];

export const createAppRouter = (menus?: Menus) => {
    const routerRoutes = routes.map((route) => {
        if (route.path === '/user') {
            return {
                ...route,
                children: filterRoutes(appRoutes, menus),
            };
        }

        return route;
    });

    return createBrowserRouter(routerRoutes as any, {
        basename: import.meta.env.BASE_URL,
    });
};
