import { Permissions } from '@features/Auth/constants';
import type { TemplateOptionType } from '@features/DataUpload/types';

export const EMPLOYEE_PAYSLIP_TEMPLATES: TemplateOptionType[] = [
    {
        label: 'Employee Payslip ( Final )',
        group: 'Employee Final Payslip',
        tableName: 'employeefinalpayslip',
        subtitle: 'Upload final payslip records for employees',
        endpoint: {
            process: 'upload-employeefinalpayslip/upload-employeefinalpayslip.php',
            download: 'process_template.php',
        },
        permission: Permissions.DataUpload.DataUploadFinalPayslip,
    },
    {
        label: 'Employee Payslip Earnings ( Final )',
        group: 'Employee Final Payslip',
        tableName: 'employeefinalpayslipearnings',
        subtitle: 'Upload final payslip earnings details for employees',
        endpoint: {
            process: 'upload-employeefinalpayslip/upload-employeefinalpayslip.php',
            download: 'process_template.php',
        },
        permission: Permissions.DataUpload.DataUploadFinalPayslip,
    },

    {
        label: 'Employee Payslip Deductions ( Final )',
        group: 'Employee Final Payslip',
        tableName: 'employeefinalpayslipdeduction',
        subtitle: 'Upload final payslip deduction details for employees',
        endpoint: {
            process: 'upload-employeefinalpayslip/upload-employeefinalpayslip.php',
            download: 'process_template.php',
        },
        permission: Permissions.DataUpload.DataUploadFinalPayslip,
    },
];
