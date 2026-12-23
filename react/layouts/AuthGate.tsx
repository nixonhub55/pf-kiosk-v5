import { type ReactNode, useEffect } from 'react';

import { useAuthStore } from '@features/Auth/store';

import LoaderOverlay from '@shared/components/LoaderOverlay';

interface AuthGateProps {
    children: ReactNode;
}

export default function AuthGate({ children }: AuthGateProps) {
    const { rehydrated, user, authChecked, fetchAuthStatus, fetchDatabases, loadingUser } = useAuthStore();

    useEffect(() => {
        fetchDatabases();

        // Fetch/validate user info whenever we have a user that hasn't been
        // checked yet: after login (setAuth resets authChecked) and on every
        // page reload (authChecked is not persisted). loadingUser is in the
        // deps so the effect retries once an in-flight login clears it —
        // fetchAuthStatus itself no-ops while loadingUser is true.
        if (rehydrated && user && !authChecked) {
            fetchAuthStatus();
        }
    }, [rehydrated, user, authChecked, loadingUser, fetchAuthStatus, fetchDatabases]);

    // No user info yet (still rehydrating, or a user is present but their
    // info hasn't been fetched/validated): show the full loader instead of
    // the app. Replacing the app here is what prevents flashes of the login
    // page or dashboard while the check is in flight.
    if (!rehydrated || (user && !authChecked)) {
        return <LoaderOverlay />;
    }

    // Overlay on top of the mounted app (don't replace it) so in-flight
    // flows like login aren't unmounted when loadingUser is toggled.
    return (
        <>
            {children}
            {loadingUser && <LoaderOverlay />}
        </>
    );
}
