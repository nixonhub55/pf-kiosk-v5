import { Permissions } from '@features/Auth/constants';
import type { TemplateOptionType } from '@features/DataUpload/types';

export const TMONTH_TEMPLATES: TemplateOptionType[] = [
    {
        label: 'Upload 13th Month',
        group: '13th Month',
        tableName: 'employee13thmonthpay',
        subtitle: 'Upload 13th month details for employees',
        fields: ['payoutDate'],
        endpoint: {
            process: 'upload-13thmonthpay/upload-13thmonthpay.php',
            download: 'process_13th_template.php',
        },
        permission: Permissions.DataUpload.DataUpload13thMonth,
    },
];
