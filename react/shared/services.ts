import { map, omit } from 'lodash';

import api from '@app/apiClient';

import { assignResourceIds, getStorage, logError } from '@common/helpers';

import { type APICallMode, type LogResourceInterface, LogStatus, type LogStatusType } from '@shared/types';

const handleLogEntryDescription = (resource: any, mode: APICallMode) => {
    const resourceString = JSON.stringify(resource);

    switch (mode.toLowerCase()) {
        case 'read':
            return `User accessed the data: ${resourceString}`;
        case 'add':
            return `User added the record: ${resourceString}`;
        case 'update':
            return `User updated the record: ${resourceString}`;
        case 'delete':
            return `User deleted the record: ${resourceString}`;
        case 'download':
            return `User downloaded the data template: ${resourceString}`;
        case 'upload':
            return `User uploaded the data template: ${resourceString}`;
        case 'process':
            return `User processed the record: ${resourceString}`;
        default:
            return `Unknown action for the record: ${resourceString}`;
    }
};

const saveActivityLogService = async (logResource: LogResourceInterface): Promise<any> => {
    const { resource, mode, module, status } = logResource;

    // Audit-log context only; username/database are never sent as
    // identity proof — the server derives them from the session (#26/#27).
    const payload = getStorage((user) => ({
        email: user.userEmail,
        user_type: user.userType,
    }));

    const description = handleLogEntryDescription(resource, mode);

    const requestBody = {
        data: {
            ...payload,
            action_type: mode,
            description,
            module,
            status,
        },
    };

    try {
        const response = await api.post('/api/activity-logs/save-activity-logs.php', requestBody);
        return response;
    } catch (error) {
        logError(error, `Error saving log entry`);
        throw error;
    }
};

export const logActivity = async (resource: any, mode: APICallMode, status: LogStatusType, module: string) => {
    const logResource = {
        resource,
        mode,
        module,
        status,
    };

    try {
        await saveActivityLogService(logResource);
    } catch (error) {
        console.error('Error logging activity:', error);
    }
};

export const updateResourceService = async <T>(
    endpoint: string,
    resource: string,
    module: string,
    mode: APICallMode,
    //updated: any[],
    updated: any,
    resourceToDelete?: T
): Promise<any> => {
    // No username/database payload: identity and tenant come from the
    // authenticated server session (#26/#27).
    const requestBody = {
        data: map(updated, (item) => omit(item, 'resourceId')), // remove resourceId key
        // marcC - 20260804 - added for Payroll Group creation
        mode: mode.toUpperCase(),
    };

    const resourceToLog = mode === 'delete' ? resourceToDelete : updated;

    try {
        if (resource == 'Company Details') {
            requestBody.data = { ...updated };
        }

        const response = await api.post(endpoint, requestBody);

        await logActivity(resourceToLog, mode, LogStatus.SUCCESS, module);

        return response;
    } catch (error) {
        const callMode = mode === 'add' ? 'adding' : mode === 'update' ? 'updating' : 'deleting';

        await logActivity(resourceToLog, mode, LogStatus.FAILED, module);

        logError(error, `Error ${callMode} ${resource}`);

        throw {
            error,
            mode,
        };
    }
};

export const fetchResources = async (
    service: () => Promise<any[]>,
    set: any,
    lastUsedId: number,
    resourceName: string
) => {
    try {
        const data = await service();

        const cleanedData = data.filter((item) => !Array.isArray(item) || item.length > 0);

        const { updatedData, updatedLastUsedId } = assignResourceIds(cleanedData, lastUsedId);

        set((state: any) => ({
            [resourceName]: {
                ...state[resourceName],
                data: updatedData.reverse(),
                fetching: false,
                fetched: true,
            },
            lastUsedId: updatedLastUsedId,
        }));
    } catch (error) {
        throw error;
    }
};

export const updateResource = async (
    service: () => Promise<any[]>,
    set: (state: any) => void,
    updatedData: any[],
    updatedLastUsedId: number,
    resourceName: string
) => {
    try {
        await service();

        set((state: any) => ({
            [resourceName]: {
                ...state[resourceName],
                data: updatedData,
            },
            lastUsedId: updatedLastUsedId,
        }));
    } catch (error: any) {
        throw error;
    }
};

export const deleteResource = async (
    service: () => Promise<any[]>,
    set: (state: any) => void,
    updatedData: any[],
    resourceName: string
) => {
    try {
        await service();

        set((state: any) => ({
            [resourceName]: {
                ...state[resourceName],
                data: updatedData,
            },
        }));
    } catch (error: any) {
        throw error;
    }
};

export const saveResourceEntity = (
    set: (state: any) => void,
    resourceName: string,
    entity: any,
    identifier: number
) => {
    set((state: any) => ({
        [resourceName]: {
            data: {
                ...state[resourceName]?.data,
                [identifier]: entity,
            },
            fetching: false,
            fetchedIds: [...(state[resourceName]?.fetchedIds || []), identifier],
        },
    }));
};
