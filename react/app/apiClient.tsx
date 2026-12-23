import axios from 'axios';

import { setAppCookies } from '@app/cookie';

import { useAuthStore } from '@features/Auth/store';

import { SUCCESS_CODES } from '@shared/types';

const apiBaseUrl = (import.meta.env.VITE_API_URL || '/pf-kiosk-v5/api').replace(/\/+$/, '');

const api = axios.create({
    baseURL: apiBaseUrl,
    timeout: 60000,
    // Send the Laravel session/XSRF cookies on API requests. Protected
    // APIs derive identity and tenant only from the server session;
    // the client never sends username/database as identity proof.
    withCredentials: true,
});

const handleExpiredToken = () => {
    const logout = useAuthStore.getState().logout;
    void logout();
};

api.interceptors.request.use(
    (config) => {
        // Existing services use /api/... paths. Axios already has /api in its base URL.
        if (config.url?.startsWith('/api/')) {
            config.url = config.url.slice('/api'.length);
        }
        return config;
    },
    (error) => Promise.reject(error)
);

api.interceptors.response.use(
    (response) => {
        const data: any = response.data;

        const { code, message } = data;

        if (code !== undefined && !SUCCESS_CODES.includes(code)) throw message;

        if (typeof data === 'string') throw data;

        if (response.config.url === '/login.php' && data.isloggedIn) setAppCookies(data.username, data.database);

        return response;
    },
    async (error) => {
        const status = error.response?.status;
        const config = error.config;

        // 419 means the XSRF header we sent no longer matches the
        // session token (stale cookie read after a failed login
        // attempt, proxy cookie quirks, etc.). Refresh cookies via a
        // lightweight session-backed GET, then retry the request once.
        // A full page reload used to be the only way to recover.
        if (status === 419 && config && !config._csrfRetried) {
            config._csrfRetried = true;

            try {
                await api.get('/api/auth/databases', { _csrfRetried: true } as any);
            } catch {
                // Fall through: retrying with refreshed cookies is best-effort.
            }

            return api.request(config);
        }

        if (status === 500) {
            const errMsg = error.response?.data?.error?.message;

            if (
                errMsg === 'Token has expired' ||
                errMsg === 'Token Signature could not be verified.' ||
                errMsg === 'The token has been blacklisted'
            ) {
                handleExpiredToken();
            }
        }

        return Promise.reject(error);
    }
);

export default api;
