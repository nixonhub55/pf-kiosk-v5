import toast from 'react-hot-toast';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { clearAppCookies } from '@app/cookie';

import { logError } from '@common/helpers';

import { getAuthStatusService, getDatabasesService, getLicenseSummaryService, logoutService } from '@features/Auth/services';
import type { AuthStateStore } from '@features/Auth/types';

let logoutInProgress = false;

export const useAuthStore = create<AuthStateStore>()(
    persist(
        (set, get) => ({
            user: null,

            license: null,

            session: {
                startedAt: Date.now(),
                lastActivityAt: Date.now(),
            },

            databases: {
                data: [],
                fetching: false,
                fetched: false,
            },

            rehydrated: false,
            loadingUser: false,
            authChecked: false,

            setAuth: ({ user }) =>
                set({
                    user,
                    // New user info must be fetched/validated before the app
                    // is shown (AuthGate gates on this); fetchAuthStatus sets it.
                    authChecked: false,
                    session: {
                        startedAt: Date.now(),
                        lastActivityAt: Date.now(),
                    },
                }),

            logout: async () => {
                if (logoutInProgress) return;
                logoutInProgress = true;

                try {
                    await logoutService();
                } catch (error) {
                    logError(error, 'Sign-out request failed');
                    toast.error('Unable to sign out. Please try again.');
                    logoutInProgress = false;
                    return;
                }

                clearAppCookies();

                set({
                    user: null,
                    license: null,
                    loadingUser: false,
                    authChecked: false,
                    session: {
                        startedAt: Date.now(),
                        lastActivityAt: Date.now(),
                    },
                    databases: {
                        data: [],
                        fetching: false,
                        fetched: false,
                    },
                });

                useAuthStore.persist.clearStorage();

                window.location.replace(import.meta.env.BASE_URL + 'login');
            },

            updateActivity: () => {
                set((state) => ({
                    session: {
                        ...state.session,
                        lastActivityAt: Date.now(),
                    },
                }));
            },

            setLoadingUser: (value) =>
                set({
                    loadingUser: value,
                }),

            setRehydrated: () =>
                set({
                    rehydrated: true,
                }),

            fetchAuthStatus: async () => {
                const { user, logout, setLoadingUser, loadingUser } = get();

                if (loadingUser) return;

                if (!user) {
                    setLoadingUser(false);
                    return;
                }

                try {
                    setLoadingUser(true);
                    const result = await getAuthStatusService();

                    // Refresh server-derived route permissions (#22) so
                    // navigation and direct routes match session rights.
                    const currentUser = get().user;

                    if (result?.menus && currentUser) {
                        set({ user: { ...currentUser, menus: result.menus } });
                    }
                } catch (error: any) {
                    // Only a definitive 401 (user no longer exists/isn't
                    // authenticated) ends the session. Transient failures
                    // (404 before the endpoint is deployed, 500, network)
                    // keep the persisted user instead of bouncing to login.
                    if (error?.response?.status === 401) {
                        logout();
                    } else {
                        logError(error, 'Auth status check failed; continuing with cached user info');
                    }
                } finally {
                    setLoadingUser(false);
                    set({ authChecked: true });
                }
            },

            fetchDatabases: async () => {
                const { databases } = get();

                if (databases.fetched || databases.fetching) return;

                set({
                    databases: {
                        ...databases,
                        fetching: true,
                    },
                });

                try {
                    const data = await getDatabasesService();
                    set({
                        databases: {
                            data,
                            fetching: false,
                            fetched: true,
                        },
                    });
                } catch (error) {
                    logError(error, 'Failed to load available databases');
                    toast.error('Could not load the database list. Check the local API connection and try again.');
                    set({
                        databases: {
                            ...get().databases,
                            fetching: false,
                        },
                    });
                }
            },

            fetchLicense: async () => {
                const { license } = get();

                if (license) return;

                try {
                    const license = await getLicenseSummaryService();

                    set({
                        license,
                    });
                } catch (error) {
                    logError(error, 'Failed to fetch license details');
                }
            },
        }),
        {
            name: 'pf-kiosk-v5-auth-storage',
            partialize: (state) => ({
                user: state.user,
            }),
            onRehydrateStorage: () => (state) => {
                state?.setRehydrated?.();
            },
        }
    )
);
