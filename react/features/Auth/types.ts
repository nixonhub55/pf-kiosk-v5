import type { AsyncListState } from '@shared/types';

export interface SessionInfo {
    startedAt: number;
    lastActivityAt: number;
}
export interface AuthStateStore {
    user: AuthUserInterface | null;
    session: SessionInfo;
    license: LicenseSummaryInterface | null;
    databases: AsyncListState<DatabaseItemInterface>;

    rehydrated: boolean;
    loadingUser: boolean;
    /** True once user info has been fetched/validated for the current user.
     *  Not persisted: every page reload re-checks (AuthGate shows the full
     *  loader while a user is present but this is false). */
    authChecked: boolean;

    // Actions
    setAuth: (data: { user: AuthUserInterface }) => void;
    updateActivity: () => void;
    logout: () => Promise<void>;

    setLoadingUser: (value: boolean) => void;
    setRehydrated: () => void;
    fetchAuthStatus: () => Promise<void>;
    fetchDatabases: () => Promise<void>;
    fetchLicense: () => Promise<void>;
}

export interface AuthUserInterface {
    id?: string;
    userId?: string;

    username: string;
    name?: string;

    userEmail?: string;

    created?: string;

    module?: string;
    userType?: string;

    databaseHash?: string;
    databaseName?: string;
    password?: string;

    isloggedIn?: boolean;

    companyName?: string;
    companyLogo?: string;

    pStatus?: string;
    lockedOut?: boolean;
    loginStatus?: string;

    lastAttempt?: string;

    pw_update_required?: boolean;
    pw_expired?: boolean;
    passwordExpiredDays?: string;

    requires_mfa?: boolean;
    requires_password_change?: boolean;
    passwordStatus?: string;

    gbln_dashboard_enabled?: boolean;
    gbln_lms_enabled?: boolean;

    // menus: Record<string, MenuNode>;
    menus?: Menus | any;
}

export type LoginPayload = Pick<AuthUserInterface, 'username' | 'password' | 'databaseHash'> & { captcha?: string };

export interface DatabaseItemInterface {
    db_name: string;
    db_description: string;
}

export interface AuthStatusInterface {
    menus?: Menus;
    username: string;
    databaseName?: string;
    lockedOut: boolean;
    lockedOutDuration: number;
    user_ip: string;
    attempted_at: string | null;
    timediff: number;
    user_attempts: string;
    logAttempts: number;
    lockedOutRecoveryType: string;
    enabled_mfa: boolean;
}

export interface DatabaseDetailInterface {
    code: number;
    name: string;
    identity_count: string;
}

export interface LicenseSummaryInterface {
    limit: string;
    total: number;
    remaining: number;
    details: DatabaseDetailInterface[] | DatabaseDetailInterface;
}

type MenuNode = {
    show: boolean;
    [key: string]: MenuNode | boolean;
};

export interface Menus {
    SystemSettings: MenuNode;
    Hris: MenuNode;
    TimeKeeping: MenuNode;
    Payroll: MenuNode;
    Reports: MenuNode;
    DataUpload: MenuNode;
    Resources: MenuNode;
}

export type Permission = (typeof Permissions)[keyof typeof Permissions] extends string
    ? (typeof Permissions)[keyof typeof Permissions]
    : string;
