import type { Permissions } from '@features/Auth/constants';

export type TemplateKey = keyof typeof Permissions.DataUpload.UploadTemplates;

export type TemplateOptionType = {
    key?: TemplateKey;
    permission?: string;
    label: string;
    subtitle: string;
    tableName?: string;
    group?: string;
    fields?: TemplateFieldKey[];
    hideDLButton?: boolean;
    endpoint: {
        process: string;
        download: string;
    };
};

export type TemplateFormValues = Partial<Record<TemplateFieldKey, string>>;

export type TemplateFieldKey =
    | 'payoutDate'
    | 'deviceFormat'
    | 'deviceFormatCSV'
    | 'general'
    | 'kiosk'
    | 'approval'
    | 'hris'
    | 'masterData'
    | 'users'
    | 'timeKeeping'
    | 'contribution'
    | 'table_name';
