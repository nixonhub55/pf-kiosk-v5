import { createElement } from 'react';

import type { DatesRangeValue } from '@mantine/dates';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import * as XLSX from 'xlsx';

dayjs.extend(relativeTime);

import type { SpotlightActionData } from '@mantine/spotlight';

import { useAuthStore } from '@features/Auth/store';

import type { APICallMode, AppRoute, ModalMode, SidebarItem, SimulateApiOptions } from '@shared/types';

export const simulateApi = async <T>({
    delay = 800,
    shouldFail = false,
    error = { message: 'Simulated API error' },
    result,
}: SimulateApiOptions<T>): Promise<T> => {
    return new Promise<T>((resolve, reject) => {
        setTimeout(() => {
            if (shouldFail) {
                reject(error);
            } else {
                resolve(result as T);
            }
        }, delay);
    });
};

export function getSidebarRoutes(routes: AppRoute[], parentPath = ''): SidebarItem[] {
    return routes.flatMap((route) => {
        const fullPath = route.index ? parentPath : `${parentPath}/${route.path ?? ''}`.replace(/\/+/g, '/');

        const items: SidebarItem[] = [];

        if (route.handle?.sidebar && route.handle.label) {
            items.push({
                path: fullPath,
                label: route.handle.label,
                icon: route.handle.icon,
            });
        }

        if (route.children) {
            items.push(...getSidebarRoutes(route.children, fullPath));
        }

        return items;
    });
}

export const buildSpotlightActions = (
    routes: AppRoute[],
    navigate: (path: string) => void,
    parentPath = '',
    basePath = '/user'
): SpotlightActionData[] => {
    return routes.flatMap((route) => {
        const fullPath = `${parentPath}/${route.path}`.replace(/\/+/g, '/');

        const actions: SpotlightActionData[] = [];
        const toShowInSpotlight = !route.handle?.hideInSpotlight;

        if (toShowInSpotlight && route.handle?.label) {
            const finalPath = `${basePath}${fullPath}`.replace(/\/+/g, '/');

            actions.push({
                id: finalPath,
                label: route.handle.label,
                description: finalPath,
                leftSection: route.handle.icon ? createElement(route.handle.icon, { size: 20 }) : undefined,
                onClick: () => navigate(finalPath),
            });
        }

        if (route.children) {
            actions.push(...buildSpotlightActions(route.children, navigate, fullPath, basePath));
        }

        return actions;
    });
};

type BadgeMode = 'simple' | 'detailed';

export function getPermissionBadge(enabled: number, total: number, mode: BadgeMode = 'simple') {
    const disabled = total - enabled;

    if (enabled === total) {
        return {
            text: mode === 'detailed' ? 'All modules enabled' : 'All enabled',
            color: 'green',
        };
    }

    if (enabled === 0) {
        return {
            text: mode === 'detailed' ? 'No modules enabled' : 'Nothing enabled',
            color: 'red',
        };
    }

    return {
        text: `${disabled} disabled`,
        color: disabled === 1 ? 'yellow' : 'orange',
    };
}

type PayloadSelector<T> = (user: NonNullable<ReturnType<typeof useAuthStore.getState>['user']>) => T;

export const getStorage = <T>(selector: PayloadSelector<T>): T => {
    const authStore = useAuthStore.getState();
    const user = authStore.user;

    if (!user) throw new Error('User is not authenticated');

    return selector(user);
};

export const createTableResource = (name: string) => ({
    name,
    lower: name.toLowerCase(),
});

type LabelMap = Record<string, { label: string }>;

export const createLabelMap = <T>(items: T[], keyField: keyof T, labelField: keyof T): LabelMap => {
    return items.reduce((acc, item) => {
        const key = String(item[keyField]);
        const label = String(item[labelField]);

        acc[key] = { label };
        return acc;
    }, {} as LabelMap);
};

export const createOptions = <T>(items: T[], valueField: keyof T, labelField: keyof T | ((item: T) => string)) => {
    if (!items) return [];
    const seen = new Set<string>();
    const options: { value: string; label: string }[] = [];

    for (const item of items) {
        if (!item) continue;
        const rawValue = item[valueField];
        if (
            rawValue === undefined ||
            rawValue === null ||
            String(rawValue) === 'undefined' ||
            String(rawValue) === ''
        ) {
            continue;
        }
        const value = String(rawValue);
        if (seen.has(value)) {
            continue;
        }
        seen.add(value);

        const label = typeof labelField === 'function' ? labelField(item) : String(item[labelField]);
        options.push({ value, label });
    }

    return options;
};

export const hasFormData = (values: Record<string, any>): boolean => {
    return Object.values(values).some((value) => value !== null && value !== undefined && value !== '');
};

export const assignResourceIds = <T extends { resourceId?: number }>(
    data: T[],
    lastUsedId: number
): { updatedData: (T & { resourceId: number })[]; updatedLastUsedId: number } => {
    const updatedData = data.map((item) => {
        if (!item.resourceId) {
            lastUsedId++; // Increment only for new itemsSS
        }
        return { ...item, resourceId: item.resourceId || lastUsedId };
    });

    return { updatedData, updatedLastUsedId: lastUsedId };
};

export const updateOrAddResource = <T extends { resourceId: number }>(
    data: T[],
    newResource: T,
    lastUsedId: number
): { updatedData: T[]; updatedLastUsedId: number; mode: APICallMode } => {
    const existingIndex = data.findIndex((item) => item.resourceId === newResource.resourceId);

    const mode = existingIndex !== -1 ? 'update' : 'add';

    if (mode === 'update') {
        data[existingIndex] = { ...data[existingIndex], ...newResource };
    } else {
        data.unshift({ ...newResource, resourceId: ++lastUsedId });
    }

    return { updatedData: data, updatedLastUsedId: lastUsedId, mode };
};

export const updateObjectResource = <T extends { resourceId: number }>(
    data: T[],
    updatedObjectResource: T,
    mode: APICallMode
): { updatedData: T[]; mode: APICallMode } => {
    const existingIndex = data.findIndex((item) => item.resourceId === updatedObjectResource.resourceId);
    const normalizedMode = mode.toLowerCase();

    if (normalizedMode === 'update') {
        data[existingIndex] = {
            ...data[existingIndex],
            ...updatedObjectResource,
        };
    } else if (normalizedMode === 'delete') {
        data.splice(existingIndex, 1);
    } else {
        data.unshift(updatedObjectResource);
    }

    return { updatedData: data, mode };
};

export const logError = (error: unknown, message: string): void => {
    if (import.meta.env.MODE === 'development') {
        console.error(message, error);
    } else {
        console.error('An error occurred:', message);
    }
};

export const timeAgo = (date?: string | Date | null) => {
    if (!date) return 'N/A';

    const d = dayjs(date);

    return d.isValid() ? d.fromNow() : 'N/A';
};

export const formatDateRange = (range: DatesRangeValue) => {
    const [start, end] = range;
    return `${dayjs(start).format('MMM DD YYYY')} – ${dayjs(end).format('MMM DD YYYY')}`;
};

export const updateArrayResourceByIndex = <T>({
    data,
    values,
    resourceIndex,
    mode,
}: {
    data: T[];
    values: T;
    resourceIndex?: number;
    mode: ModalMode;
}) => {
    if (mode === 'add') return [...data, values];

    return data.map((item, i) => (i === resourceIndex ? values : item));
};

export const getCallMode = (mode: string): string => {
    const modeMap: Record<string, string> = {
        get: 'getting',
        read: 'accessing',
        add: 'adding',
        save: 'saving',
        post: 'posting',
        update: 'updating',
        download: 'downloading',
        process: 'processing',
        upload: 'uploading',
        delete: 'deleting',
        report: 'generating',
    };

    return modeMap[mode.toLowerCase()] ?? 'deleting';
};

export const handleFileUpload = async (file: File) => {
    const data = await file.arrayBuffer();

    const workbook = XLSX.read(data, {
        type: 'array',
        cellDates: false,
    });

    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];

    // const rows = XLSX.utils.sheet_to_json(worksheet);
    const rows = XLSX.utils.sheet_to_json(worksheet, {
        raw: false,
    });

    return rows;
};

export function removeBlankRows<T>(rows: T[] = [], isBlank: (row: T) => boolean): T[] {
    return rows.filter((row) => !isBlank(row));
}

export interface RequiredField {
    column_name: string;
    data_key: string;
    isRequired: number | boolean | null;
}

export const isRequiredField = (requiredFields: RequiredField[] = [], columnName: string): boolean => {
    return requiredFields.some((field) => field.column_name === columnName && Number(field.isRequired) === 1);
};

export const formatCurrency = (value: number) =>
    value.toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    });
