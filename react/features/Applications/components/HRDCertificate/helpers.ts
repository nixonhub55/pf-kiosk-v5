import type { CertificateType, HrdCertificateApplication, HrdCertificateFormValues, HrdCertificateSubmitPayload } from './types';

export const certTypeOptions: { value: CertificateType; label: string; description: string }[] = [
    {
        value: 'checkEWC',
        label: 'COEC (Employment w/ Compensation)',
        description: 'Certificate of Employment showing your compensation details.',
    },
    {
        value: 'checkEWNC',
        label: 'Certificate of Employment (Date Hired w/o Compensation)',
        description: 'Certificate of Employment showing your date hired, without compensation.',
    },
    {
        value: 'checkHDMF',
        label: 'HDMF Certificate of Compensation',
        description: 'Certificate of compensation for HDMF requirements.',
    },
    {
        value: 'checkCC',
        label: 'Clearance Certificate',
        description: 'Employment clearance certificate.',
    },
    {
        value: 'checkOC',
        label: 'Other Certificate',
        description: 'Another certificate; please specify below.',
    },
];

// Stored labels -> Blade checkbox ids (the SP maps ids back to labels).
const certTypeByStored: Record<string, CertificateType> = {
    COEwithCompensation: 'checkEWC',
    COEnoCompensation: 'checkEWNC',
    HDMFCertOfCompenstn: 'checkHDMF',
    ClearanceCertificate: 'checkCC',
    OtherCertificate: 'checkOC',
};

const certTypeLabels: Record<string, string> = {
    COEwithCompensation: 'COEC (Employment w/ Compensation)',
    COEnoCompensation: 'Certificate of Employment (Date Hired w/o Compensation)',
    HDMFCertOfCompenstn: 'HDMF Certificate of Compensation',
    ClearanceCertificate: 'Clearance Certificate',
    OtherCertificate: 'Other Certificate',
};

const visaForWhoseByStored: Record<string, string> = {
    fwaEmployee: 'checkEmp',
    fwaSpouse: 'checkSP',
    fwaOthers: 'checkSPE',
};

const visaForWhoseLabels: Record<string, string> = {
    fwaEmployee: 'Employee',
    fwaSpouse: 'Spouse',
    fwaOthers: 'Others',
};

const visaKindByStored: Record<string, string> = {
    kovTourist: 'checkTR',
    kovImmigrant: 'checkIM',
    kovOthers: 'checkSPE2',
};

const visaKindLabels: Record<string, string> = {
    kovTourist: 'Tourist',
    kovImmigrant: 'Immigrant',
    kovOthers: 'Others',
};

export const certificateTypeLabel = (value?: string | null): string => {
    if (!value) return '';

    return certTypeLabels[value] ?? value;
};

export const visaForWhoseLabel = (value?: string | null): string => {
    if (!value) return '';

    return visaForWhoseLabels[value] ?? value;
};

export const visaKindLabel = (value?: string | null): string => {
    if (!value) return '';

    return visaKindLabels[value] ?? value;
};

// SP rows store flags as '0' / '1' strings; Blade posts booleans.
export const toBool = (value?: string | number | boolean | null): boolean =>
    value === true || value === 1 || value === '1' || value === 'true';

export const toDateValue = (value?: string | null): string | null => (value ? value.slice(0, 10) : null);

export const applicationToFormValues = (
    row: HrdCertificateApplication | undefined,
    encId: string
): HrdCertificateFormValues => ({
    appIdEnc: encId,
    dateNeeded: toDateValue(row?.dateNeeded),
    certType: (row?.certOfemp && certTypeByStored[row.certOfemp]) || '',
    certOtherDetail: row?.otherCertDetail ?? '',
    creditCard: toBool(row?.creditCardApp),
    creditCardBank: row?.creditCardAppBank ?? '',
    visa: toBool(row?.visaApp),
    visaCountry: row?.visaAppCtry ?? '',
    visaForWhose: visaForWhoseByStored[row?.visaAppForWhose ?? ''] ?? '',
    visaForWhoseOther: row?.visaAppForWhoseOtherDetail ?? '',
    visaKind: visaKindByStored[row?.visaAppKind ?? ''] ?? '',
    visaKindOther: row?.visaAppKindOtherDetail ?? '',
    loan: toBool(row?.loanApp),
    loanInstitution: row?.loanAppInstitution ?? '',
    idApplication: toBool(row?.idApp),
    idHospital: row?.idAppHospital ?? '',
    idRecipient: row?.idAppHospRecipient ?? '',
    otherPurpose: toBool(row?.otherPurpose),
    otherPurposeDetail: row?.otherPurposeDetail ?? '',
});

export const buildSubmitPayload = (
    values: HrdCertificateFormValues,
    pintMode: 0 | 1
): HrdCertificateSubmitPayload => {
    const isOtherCert = values.certType === 'checkOC';
    const isClearance = values.certType === 'checkCC';
    const isVisaOthers = values.visaForWhose === 'checkSPE';
    const isVisaKindOthers = values.visaKind === 'checkSPE2';

    return {
        pint_mode: pintMode,
        appNo: values.appIdEnc || '0',
        r_dateNeeded: values.dateNeeded ?? '',
        r_certOfemp: values.certType,
        r_creditCardApp: values.creditCard,
        r_creditCardAppBank: values.creditCard ? values.creditCardBank.trim() : '',
        r_visaApp: values.visa,
        r_visaAppCtry: values.visa ? values.visaCountry.trim() : '',
        r_visaAppForWhose: values.visa ? values.visaForWhose : '',
        r_visaAppForWhoseOtherDetail: values.visa && isVisaOthers ? values.visaForWhoseOther.trim() : '',
        r_visaAppKind: values.visa ? values.visaKind : '',
        r_visaAppKindOtherDetail: values.visa && isVisaKindOthers ? values.visaKindOther.trim() : '',
        r_loanApp: values.loan,
        r_loanAppInstitution: values.loan ? values.loanInstitution.trim() : '',
        r_idApp: values.idApplication,
        r_idAppHospital: values.idApplication ? values.idHospital.trim() : '',
        r_idAppHospRecipient: values.idApplication ? values.idRecipient.trim() : '',
        r_otherPurpose: values.otherPurpose,
        r_otherPurposeDetail: values.otherPurpose ? values.otherPurposeDetail.trim() : '',
        // Blade quirk: the SP stores hdmf = 0 always (it posted a text
        // input's .checked); the HDMF request lives in r_certOfemp.
        r_clearanceCert: isClearance,
        r_otherCert: isOtherCert,
        r_otherCertDetail: isOtherCert ? values.certOtherDetail.trim() : '',
    };
};
