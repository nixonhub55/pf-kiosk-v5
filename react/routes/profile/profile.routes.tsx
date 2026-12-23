import { lazy } from 'react';

import { IconCertificate, IconHeartHandshake, IconSchool, IconSteeringWheel, IconUser, IconWallet } from '@tabler/icons-react';

const PersonalInformationTabForm = lazy(
    () => import('@features/Profile/PersonalInformation/components/PersonalInformationTabForm')
);

const PayrollTabForm = lazy(() => import('@features/Profile/PersonalInformation/components/PayrollTabForm'));

const EmergencyContactsTab = lazy(() =>
    import('@features/Profile/PersonalInformation/components/ProfileRepeatableSections').then((m) => ({
        default: m.EmergencyContactsTab,
    }))
);

const EducationTab = lazy(() =>
    import('@features/Profile/PersonalInformation/components/ProfileRepeatableSections').then((m) => ({
        default: m.EducationTab,
    }))
);

const EmploymentTab = lazy(() =>
    import('@features/Profile/PersonalInformation/components/ProfileRepeatableSections').then((m) => ({
        default: m.EmploymentTab,
    }))
);

const TrainingTab = lazy(() =>
    import('@features/Profile/PersonalInformation/components/ProfileRepeatableSections').then((m) => ({
        default: m.TrainingTab,
    }))
);

const HmoDependentsTab = lazy(() =>
    import('@features/Profile/PersonalInformation/components/ProfileRepeatableSections').then((m) => ({
        default: m.HmoDependentsTab,
    }))
);

// Tabs mirror the /api/profile bundles (#19), one bundle section per
// tab: Personal Information (main details), the repeatable detail
// sections, and read-only Payroll. The previous HRIS-scaffold tabs
// (Employment Information, Accountability Items, Loan Overview,
// Leave Type) had no matching profile APIs and were removed.
export const profileIndentityRoutes = [
    {
        path: 'personal-information',
        handle: {
            label: 'Personal Information',
            icon: IconUser,
            requiredFieldGroup: 'identity',
        },
        approvalKey: 'identity',
        component: PersonalInformationTabForm,
    },
    {
        path: 'emergency-contacts',
        handle: {
            label: 'Emergency Contacts',
            icon: IconHeartHandshake,
            requiredFieldGroup: 'identity',
        },
        approvalKey: 'identity',
        component: EmergencyContactsTab,
    },
    {
        path: 'education',
        handle: {
            label: 'Education',
            icon: IconSchool,
            requiredFieldGroup: 'identity',
        },
        approvalKey: 'identity',
        component: EducationTab,
    },
    {
        path: 'employment',
        handle: {
            label: 'Employment',
            icon: IconSteeringWheel,
            requiredFieldGroup: 'identity',
        },
        approvalKey: 'identity',
        component: EmploymentTab,
    },
    {
        path: 'training',
        handle: {
            label: 'Training',
            icon: IconCertificate,
            requiredFieldGroup: 'identity',
        },
        approvalKey: 'identity',
        component: TrainingTab,
    },
    {
        path: 'hmo-dependents',
        handle: {
            label: 'HMO Dependents',
            icon: IconHeartHandshake,
            requiredFieldGroup: 'identity',
        },
        approvalKey: 'identity',
        component: HmoDependentsTab,
    },
    {
        path: 'payroll',
        handle: {
            label: 'Payroll',
            icon: IconWallet,
            requiredFieldGroup: 'identity',
        },
        approvalKey: 'identity',
        component: PayrollTabForm,
    },
] as const;
