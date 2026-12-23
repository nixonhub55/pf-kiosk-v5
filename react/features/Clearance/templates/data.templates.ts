import type { TemplateOptionType } from '@features/DataUpload/types';

export const DATA_TEMPLATES: TemplateOptionType[] = [
    // Time & Attendance
    {
        key: 'DataUploaddtrlogs',
        group: 'Time & Attendance',
        label: 'Upload DTR Logs',
        tableName: 'dtrlogs_temp',
        subtitle: 'Upload employee daily time record logs',
        fields: ['deviceFormat'],
        endpoint: {
            process: 'upload-dtrlogs/upload-dtrlogs.php',
            download: 'process_template.php',
        },
    },
    {
        key: 'DataUploaddtrlogs',
        group: 'Time & Attendance',
        label: 'Upload DTR Logs CSV',
        subtitle: 'Upload employee DTR logs using CSV format',
        fields: ['deviceFormatCSV'],
        hideDLButton: true,
        endpoint: {
            process: 'upload-dtrlogs-csv/upload-dtrlogs.php',
            download: '',
        },
    },

    {
        key: 'TimeKeepingUpload',
        group: 'Time & Attendance',
        label: 'Time Keeping Upload Template',
        subtitle: 'Upload employee timekeeping configurations and records',
        fields: ['timeKeeping'],
        endpoint: {
            process: 'upload-timekeeping/upload-timekeeping.php',
            download: 'process_template_general.php',
        },
    },

    // Payroll & Contributions
    {
        key: 'DataUploademployeepayslip',
        group: 'Payroll & Contributions',
        label: 'Employee Payslip',
        tableName: 'employeepayslip',
        subtitle: 'Upload payslip records for employees',
        endpoint: {
            process: 'upload-employeepayslip/upload-employeepayslip.php',
            download: 'process_template.php',
        },
    },
    {
        key: 'DataUploademployeepayslip',
        group: 'Payroll & Contributions',
        label: 'Employee Payslip Earnings',
        tableName: 'employeepayslipearnings',
        subtitle: 'Upload payslip earnings details for employees',
        endpoint: {
            process: 'upload-employeepayslip/upload-employeepayslip.php',
            download: 'process_template.php',
        },
    },
    {
        key: 'DataUploademployeepayslip',
        group: 'Payroll & Contributions',
        label: 'Employee Payslip Deductions',
        tableName: 'employeepayslipdeduction',
        subtitle: 'Upload payslip deduction details for employees',
        endpoint: {
            process: 'upload-employeepayslip/upload-employeepayslip.php',
            download: 'process_template.php',
        },
    },
    {
        key: 'DataUploademployeepayslip',
        group: 'Payroll & Contributions',
        label: 'Employee Final Payslip DTR',
        tableName: 'employeefinalpayslipdtr',
        subtitle: 'Upload final payslip DTR records for employees',
        fields: [],
        endpoint: {
            process: 'upload-employeefinalpayslip/upload-employeefinalpayslip.php',
            download: 'process_template.php',
        },
    },
    {
        key: 'ContributionUpload',
        group: 'Payroll & Contributions',
        label: 'Contribution Upload Template',
        subtitle: 'Upload employee contribution and statutory records',
        fields: ['contribution'],
        endpoint: {
            process: 'upload-contribution/upload-contribution.php',
            download: 'process_template_general.php',
        },
    },

    // Employee & HR
    {
        key: 'HrisUpload',
        group: 'Employee & HR',
        label: 'HRIS Upload Template',
        subtitle: 'Upload HRIS master and employee records',
        fields: ['hris'],
        endpoint: {
            process: 'upload-hris/upload-hris.php',
            download: 'process_template_general.php',
        },
    },
    {
        key: 'IdentityUpload',
        group: 'Employee & HR',
        label: 'Identity Upload Template',
        subtitle: 'Upload employee identity and personal information',
        fields: ['masterData'],
        endpoint: {
            process: 'upload-identity/upload-identity.php',
            download: 'process_template.php',
        },
    },

    // System & Administration
    {
        key: 'GeneralUpload',
        group: 'System & Administration',
        label: 'General Upload Template',
        subtitle: 'Upload general system configuration data',
        fields: ['general'],
        endpoint: {
            process: 'upload-general/upload-general.php',
            download: 'process_template_general.php',
        },
    },
    {
        key: 'KioskUpload',
        group: 'System & Administration',
        label: 'Kiosk Upload Template',
        subtitle: 'Upload kiosk-related employee records',
        fields: ['kiosk'],
        endpoint: {
            process: 'upload-kiosk/upload-kiosk.php',
            download: 'process_template.php',
        },
    },
    {
        key: 'ApprovalSettingUpload',
        group: 'System & Administration',
        label: 'Approval Settings Upload Template',
        subtitle: 'Upload approval workflow and settings data',
        fields: ['approval'],
        endpoint: {
            process: 'upload-approvalsetting/upload-approvalsetting.php',
            download: 'process_template.php',
        },
    },
    {
        key: 'UsersUpload',
        group: 'System & Administration',
        label: 'Users Upload Template',
        subtitle: 'Upload system user accounts and access information',
        fields: ['users'],
        endpoint: {
            process: 'upload-users/upload-users.php',
            download: 'process_template.php',
        },
    },
];
