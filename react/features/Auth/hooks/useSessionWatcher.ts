import { useEffect, useRef } from 'react';

import { useAuthStore } from '@features/Auth/store';

const IDLE_TIMEOUT = 10 * 60 * 1000; // 10 minutes
const MAX_SESSION = 4 * 60 * 60 * 1000; // 4 hours
const CHECK_INTERVAL = 30 * 1000; // 30 seconds

const ACTIVITY_EVENTS = ['mousedown', 'keydown', 'touchstart', 'scroll'] as const;

/**
 * Client-side idle / max-duration session watcher. The server session
 * lifetime (SESSION_LIFETIME, enforced by CheckSession + AuthGate
 * 401 handling) remains the hard backstop; this only adds the
 * friendly in-app logout at 10 min idle / 4 h max.
 *
 * Clocks live in refs so effect re-runs (e.g. when the user object
 * identity changes after fetchAuthStatus merges fresh menus) do not
 * reset the idle/max timers mid-session.
 */
export const useSessionWatcher = () => {
    const user = useAuthStore((state) => state.user);
    const rehydrated = useAuthStore((state) => state.rehydrated);
    const logout = useAuthStore((state) => state.logout);

    const hasUser = Boolean(user);
    const logoutRef = useRef(logout);
    const startedAtRef = useRef<number | null>(null);
    const lastActivityRef = useRef(0);

    useEffect(() => {
        logoutRef.current = logout;
    }, [logout]);

    useEffect(() => {
        if (!rehydrated || !hasUser) {
            startedAtRef.current = null;
            return;
        }

        if (startedAtRef.current === null) {
            startedAtRef.current = Date.now();
            lastActivityRef.current = Date.now();
        }

        const handleActivity = () => {
            lastActivityRef.current = Date.now();
        };

        ACTIVITY_EVENTS.forEach((event) => {
            window.addEventListener(event, handleActivity, {
                passive: true,
            });
        });

        const interval = window.setInterval(() => {
            const now = Date.now();
            const startedAt = startedAtRef.current ?? now;

            if (now - lastActivityRef.current >= IDLE_TIMEOUT) {
                console.warn('[SESSION] Idle timeout');
                logoutRef.current();
                return;
            }

            if (now - startedAt >= MAX_SESSION) {
                console.warn('[SESSION] Max session');
                logoutRef.current();
            }
        }, CHECK_INTERVAL);

        return () => {
            ACTIVITY_EVENTS.forEach((event) => {
                window.removeEventListener(event, handleActivity);
            });

            window.clearInterval(interval);
        };
    }, [rehydrated, hasUser]);
};
