import type { ComponentType, ReactElement } from 'react';
import type { RouteObject } from 'react-router-dom';

export interface Column<T> {
    key: keyof T | 'actions';
    label: string;
    render?: (row: T, index: number) => React.ReactNode;
}

export type Option = {
    value: string;
    label: string;
};

export type LoadingParams<TResource extends string = string> = {
    resource?: TResource;
    isLoading: boolean;
    key: 'fetching' | 'updating';
};
export type AsyncListState<T> = {
    data: T[];
    fetching?: boolean;
    fetched: boolean;
    updating?: boolean;
    error?: string | null;
};

export type AsyncEntityState<T> = {
    data: Record<string | number, T>;
    fetching: boolean;
    updating?: boolean;

    fetchedIds: (string | number)[];
};

export type AsyncAnyEntityState<T> = {
    data: T | null;
    fetching: boolean;
    fetched: boolean;
    updating?: boolean;
    fetchedIds?: any;
};

export type SimulateApiOptions<T> = {
    delay?: number;
    shouldFail?: boolean;
    error?: any;
    result?: T;
};

export const RouteStatus = {
    Active: 'active',
    UnderDevelopment: 'under-development',
    Maintenance: 'maintenance',
    Deprecated: 'deprecated',
} as const;

export type RouteStatus = (typeof RouteStatus)[keyof typeof RouteStatus];
export type AppRoute = RouteObject & {
    handle?: {
        label?: string;
        sidebar?: boolean;
        icon?: ComponentType<{ size?: number }>;
        nav?: {
            hidden: boolean;
        };
        sidebarRoot?: boolean;
        hideInSpotlight?: boolean;
        permission?: string;
        external?: boolean;
        status?: RouteStatus;
    };
    element?: ReactElement;
    children?: AppRoute[];
};

export type SidebarItem = {
    path: string;
    label: string;
    icon?: ComponentType<{ size?: number }>;
};

export type ModalMode = 'add' | 'edit' | null;
export type APICallMode =
    | 'report'
    | 'clone'
    | 'login'
    | 'get'
    | 'read'
    | 'add'
    | 'update'
    | 'delete'
    | 'download'
    | 'upload'
    | 'process'
    | 'READ'
    | 'ADD'
    | 'UPDATE'
    | 'DELETE';

export type MenuNode = {
    show?: boolean;
    [key: string]: MenuNode | boolean | undefined;
};

export const BooleanLabels: Record<string, { label: string; color: string }> = {
    '1': { label: 'Yes', color: 'green' },
    Y: { label: 'Yes', color: 'green' },
    '0': { label: 'No', color: 'gray' },
    '': { label: 'No', color: 'gray' },
    N: { label: 'No', color: 'gray' },
    null: { label: 'No', color: 'gray' },
};

export interface LogEntry {
    data: {
        action_type: APICallMode;
        database: string;
        description: string;
        email: string;
        module: string;
        status: string;
        user_type: string;
        username: string;
    };
    database: string;
    username: string;
}

export const LogStatus = {
    SUCCESS: 'success',
    FAILED: 'failed',
} as const;

export type LogStatusType = (typeof LogStatus)[keyof typeof LogStatus];

export interface LogResourceInterface {
    resource: any;
    mode: APICallMode;
    module: string;
    status: string;
}

export const ResponseCode = {
    Success: 0,
    HttpSuccess: 200,
    Error: 1,
} as const;

export type ResponseCode = (typeof ResponseCode)[keyof typeof ResponseCode];
export interface APICallResponse {
    code: ResponseCode;
    message: string;
}

export const SUCCESS_CODES = [ResponseCode.Success, ResponseCode.HttpSuccess] as const;
