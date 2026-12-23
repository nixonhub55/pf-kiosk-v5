import { Permissions } from '@features/Auth/constants';
import type { TemplateOptionType } from '@features/DataUpload/types';

export const EMPLOYMENT_TEMPLATES: TemplateOptionType[] = [
    {
        label: 'Upload Employment History',
        group: 'Employment History',
        tableName: 'employeeemployementhistory',
        subtitle: 'Upload previous employment details for employees',
        endpoint: {
            process: 'upload-employment-history/upload-employment-history.php',
            download: 'process_template.php',
        },
        permission: Permissions.DataUpload.DataUploadEmploymentHistory,
    },
];
