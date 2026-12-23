export const Permissions = {
    SystemSettings: {
        Root: 'SystemSettings',

        Contribution: {
            Root: 'SystemSettings.Contribution',
            Pagibig: 'SystemSettings.Contribution.Pagibig',
            Philhealth: 'SystemSettings.Contribution.Philhealth',
            SSS: 'SystemSettings.Contribution.SSS',
            Tax: 'SystemSettings.Contribution.Tax',
            YearTax: 'SystemSettings.Contribution.YearTax',
        },

        General: {
            Root: 'SystemSettings.General',

            ApprovalSettings: {
                Root: 'SystemSettings.General.ApprovalSettings',
                ApprovalStages: 'SystemSettings.General.ApprovalSettings.ApprovalStages',
                ApprovalTemplates: 'SystemSettings.General.ApprovalSettings.ApprovalTemplates',
            },

            CompanySettings: 'SystemSettings.General.CompanySettings',
            CostCenter: 'SystemSettings.General.CostCenter',
            Holiday: 'SystemSettings.General.Holiday',
            CompanyHoliday: 'SystemSettings.General.CompanyHoliday',
            HouseBank: 'SystemSettings.General.HouseBank',
            Signatories: 'SystemSettings.General.Signatories',
            SpecialBonusType: 'SystemSettings.General.SpecialBonusType',
            Locations: 'SystemSettings.General.Locations',
            Currency: 'SystemSettings.General.Currency',
            Regions: 'SystemSettings.General.Regions',
            RegionalDailyMinimumWage: 'SystemSettings.General.RegionalDailyMinimumWage',
            PayrollJvMapping: 'SystemSettings.General.PayrollJvMapping',

            Users: {
                Root: 'SystemSettings.General.Users',
                UserSetup: 'SystemSettings.General.Users.UserSetup',
            },

            Authorization: {
                Root: 'SystemSettings.General.Authorization',
                UserAuthorization: 'SystemSettings.General.Authorization.UserAuthorization',
            },

            GovernmentCompliance: {
                Root: 'SystemSettings.General.GovernmentCompliance',
                DOLE: {
                    Root: 'SystemSettings.General.GovernmentCompliance.DOLE',
                    DoubleHolidaySetup: 'SystemSettings.General.GovernmentCompliance.DOLE.DoubleHolidaySetup',
                },
            },
        },

        Hris: {
            Root: 'SystemSettings.Hris',

            Benefits: 'SystemSettings.Hris.Benefits',
            Biometrics: 'SystemSettings.Hris.Biometrics',
            Department: 'SystemSettings.Hris.Department',

            Earnings: {
                Root: 'SystemSettings.Hris.Earnings',
                EarningsSetup: 'SystemSettings.Hris.Earnings.EarningsSetup',
                OTAllowance: 'SystemSettings.Hris.Earnings.OTAllowance',
                BonusIncentivesSetup: 'SystemSettings.Hris.Earnings.BonusIncentivesSetup',
            },

            Deductions: 'SystemSettings.Hris.Deductions',
            EmploymentStatus: 'SystemSettings.Hris.EmploymentStatus',
            JobCategory: 'SystemSettings.Hris.JobCategory',
            LeaveCreditManagement: 'SystemSettings.Hris.LeaveCreditManagement',
            LeaveSetup: 'SystemSettings.Hris.LeaveSetup',
            Position: 'SystemSettings.Hris.Position',
            ContributionPayment: 'SystemSettings.Hris.ContributionPayment',
            LeaveHandlerSetup: 'SystemSettings.Hris.LeaveHandlerSetup',
            BiometricsDeviceFormat: 'SystemSettings.Hris.BiometricsDeviceFormat',
            Division: 'SystemSettings.Hris.Division',
            IdentityCustomFields: 'SystemSettings.Hris.IdentityCustomFields',
            Training: 'SystemSettings.Hris.Training',
            ClearanceForm: 'SystemSettings.Hris.ClearanceForm',
            IdentityRequiredFields: 'SystemSettings.Hris.IdentityRequiredFields',

            OrganizationStructure: {
                Root: 'SystemSettings.Hris.OrganizationStructure',
                CompanyStructure: 'SystemSettings.Hris.OrganizationStructure.CompanyStructure',

                OrganizationHierarchy: {
                    Root: 'SystemSettings.Hris.OrganizationStructure.OrganizationHierarchy',
                    BusinessUnit: 'SystemSettings.Hris.OrganizationStructure.OrganizationHierarchy.BusinessUnit',
                    Department: 'SystemSettings.Hris.OrganizationStructure.OrganizationHierarchy.Department',
                    Division: 'SystemSettings.Hris.OrganizationStructure.OrganizationHierarchy.Division',
                    Teams: 'SystemSettings.Hris.OrganizationStructure.OrganizationHierarchy.Teams',
                },
            },

            BiometricManagement: {
                Root: 'SystemSettings.Hris.BiometricManagement',
                BiometricsDeviceFormat: 'SystemSettings.Hris.BiometricManagement.BiometricsDeviceFormat',
                Biometrics: 'SystemSettings.Hris.BiometricManagement.Biometrics',
                BiometricCards: 'SystemSettings.Hris.BiometricManagement.BiometricCards',
            },
        },

        Payroll: {
            Root: 'SystemSettings.Payroll',

            DoleSetup: 'SystemSettings.Payroll.DoleSetup',
            PayrollConfiguration: 'SystemSettings.Payroll.PayrollConfiguration',
            PayrollGroup: 'SystemSettings.Payroll.PayrollGroup',
            PayrollPeriod: 'SystemSettings.Payroll.PayrollPeriod',
            DeminimisSetup: 'SystemSettings.Payroll.DeminimisSetup',
            Form2316Particulars: 'SystemSettings.Payroll.Form2316Particulars',
            Form2316Items: 'SystemSettings.Payroll.Form2316Items',
            AlphalistItems: 'SystemSettings.Payroll.AlphalistItems',
        },

        TimeKeeping: {
            Root: 'SystemSettings.TimeKeeping',

            LateConversion: 'SystemSettings.TimeKeeping.LateConversion',
            ScheduleMaster: 'SystemSettings.TimeKeeping.ScheduleMaster',
            ScheduleShifts: 'SystemSettings.TimeKeeping.ScheduleShifts',
            UndertimeConversion: 'SystemSettings.TimeKeeping.UndertimeConversion',
            OverBreak: 'SystemSettings.TimeKeeping.OverBreak',
        },

        Report: {
            Root: 'SystemSettings.Report',
            CustomReport: 'SystemSettings.Report.CustomReport',
            ReportParticular: 'SystemSettings.Report.ReportParticular',
        },
    },

    Hris: {
        Root: 'Hris',

        PersonalInformation: {
            Root: 'Hris.PersonalInformation',

            Identity: {
                Root: 'Hris.PersonalInformation.Identity',

                PersonalInformation: 'Hris.PersonalInformation.Identity.PersonalInformation',

                BankAccounts: 'Hris.PersonalInformation.Identity.BankAccounts',
                Benefits: 'Hris.PersonalInformation.Identity.Benefits',
                Deductions: 'Hris.PersonalInformation.Identity.Deductions',
                Dependent: 'Hris.PersonalInformation.Identity.Dependent',
                Earnings: 'Hris.PersonalInformation.Identity.Earnings',
                Education: 'Hris.PersonalInformation.Identity.Education',

                EmployeeMovement: {
                    Root: 'Hris.PersonalInformation.Identity.EmployeeMovement',

                    Status: 'Hris.PersonalInformation.Identity.EmployeeMovement.Status',
                    CostCode: 'Hris.PersonalInformation.Identity.EmployeeMovement.CostCode',
                    DepartmentCode: 'Hris.PersonalInformation.Identity.EmployeeMovement.DepartmentCode',
                    DivisionCode: 'Hris.PersonalInformation.Identity.EmployeeMovement.DivisionCode',
                    PositionCode: 'Hris.PersonalInformation.Identity.EmployeeMovement.PositionCode',
                    JobCategoryCode: 'Hris.PersonalInformation.Identity.EmployeeMovement.JobCategoryCode',
                    LaborCode: 'Hris.PersonalInformation.Identity.EmployeeMovement.LaborCode',
                    VatRegistered: 'Hris.PersonalInformation.Identity.EmployeeMovement.VatRegistered',
                    Rate: 'Hris.PersonalInformation.Identity.EmployeeMovement.Rate',
                    DateEffective: 'Hris.PersonalInformation.Identity.EmployeeMovement.DateEffective',
                    DateEnd: 'Hris.PersonalInformation.Identity.EmployeeMovement.DateEnd',
                    RateType: 'Hris.PersonalInformation.Identity.EmployeeMovement.RateType',
                    RegionCode: 'Hris.PersonalInformation.Identity.EmployeeMovement.RegionCode',
                    Cola: 'Hris.PersonalInformation.Identity.EmployeeMovement.Cola',
                    Currency: 'Hris.PersonalInformation.Identity.EmployeeMovement.Currency',
                    SalaryIncreasePercent: 'Hris.PersonalInformation.Identity.EmployeeMovement.SalaryIncreasePercent',
                    Remarks: 'Hris.PersonalInformation.Identity.EmployeeMovement.Remarks',
                    Allowance: 'Hris.PersonalInformation.Identity.EmployeeMovement.Allowance',
                },

                EmploymentHistory: 'Hris.PersonalInformation.Identity.EmploymentHistory',
                LeaveCredit: 'Hris.PersonalInformation.Identity.LeaveCredit',
                LeaveLedger: 'Hris.PersonalInformation.Identity.LeaveLedger',
                BiometricsInfo: 'Hris.PersonalInformation.Identity.BiometricsInfo',
                SeminarAttended: 'Hris.PersonalInformation.Identity.SeminarAttended',
                UploadPictureESig: 'Hris.PersonalInformation.Identity.UploadPictureESig',
                PayrollInformation: 'Hris.PersonalInformation.Identity.PayrollInformation',

                IdentityCustomFields: 'Hris.PersonalInformation.Identity.IdentityCustomFields',

                Accountability: 'Hris.PersonalInformation.Identity.Accountability',
                MedicalRecords: 'Hris.PersonalInformation.Identity.MedicalRecords',
                Contacts: 'Hris.PersonalInformation.Identity.Contacts',
            },
        },

        HrisApproval: 'Hris.HrisApproval',

        ChangeIdentityId: 'Hris.ChangeIdentityId',

        PeriodBatchUpdate: 'Hris.PeriodBatchUpdate',

        OrganizationStructure: {
            Root: 'Hris.OrganizationStructure',

            HomePage: 'Hris.OrganizationStructure.HomePage',

            OrganizationChart: 'Hris.OrganizationStructure.OrganizationChart',

            AuditLogs: 'Hris.OrganizationStructure.AuditLogs',
        },

        TransferEmployee: 'Hris.TransferEmployee',

        PerformanceAppraisalForm: 'Hris.PerformanceAppraisalForm',
    },

    TimeKeeping: {
        Root: 'TimeKeeping',

        AttendanceGeneration: 'TimeKeeping.AttendanceGeneration',
        DTR: 'TimeKeeping.DTR',
        DTRBatchPosting: 'TimeKeeping.DTRBatchPosting',
        DTRBatchProcessing: 'TimeKeeping.DTRBatchProcessing',
        PostedDTR: 'TimeKeeping.PostedDTR',
        ScheduleTagging: 'TimeKeeping.ScheduleTagging',
        ApplicationCancellation: 'TimeKeeping.ApplicationCancellation',
        LeaveAccrual: 'TimeKeeping.LeaveAccrual',
        LeaveReplenishment: 'TimeKeeping.LeaveReplenishment',
        InitializeData: 'TimeKeeping.InitializeData',

        LeaveCreditManagement: {
            Root: 'TimeKeeping.LeaveCreditManagement',
            LeaveAccrual: 'TimeKeeping.LeaveCreditManagement.LeaveAccrual',
            LeaveReplenishment: 'TimeKeeping.LeaveCreditManagement.LeaveReplenishment',
            EmployeeLeaveReset: 'TimeKeeping.LeaveCreditManagement.EmployeeLeaveReset',
        },

        DTRAdjustmentBatchProcessing: 'TimeKeeping.DTRAdjustmentBatchProcessing',
    },

    Payroll: {
        Root: 'Payroll',

        BankFileGeneration: 'Payroll.BankFileGeneration',

        FinalPayProcess: {
            Root: 'Payroll.FinalPayProcess',
            FinalPayBatchProcessing: 'Payroll.FinalPayProcess.FinalPayBatchProcessing',
            FinalPayslip: 'Payroll.FinalPayProcess.FinalPayslip',
        },

        NthMonthProcess: {
            Root: 'Payroll.NthMonthProcess',
            EmployeeNthMonth: 'Payroll.NthMonthProcess.EmployeeNthMonth',
            NthMonthBatchProcessing: 'Payroll.NthMonthProcess.NthMonthBatchProcessing',
        },

        PayrollAdminProcess: {
            Root: 'Payroll.PayrollAdminProcess',
            PayslipApprovalProcess: 'Payroll.PayrollAdminProcess.PayslipApprovalProcess',
            PayslipPostingProcess: 'Payroll.PayrollAdminProcess.PayslipPostingProcess',
            FinalTaxClosing: 'Payroll.PayrollAdminProcess.FinalTaxClosing',
        },

        PayrollProcess: {
            Root: 'Payroll.PayrollProcess',
            UploadSummary: 'Payroll.PayrollProcess.UploadSummary',
            EmployeePayslip: 'Payroll.PayrollProcess.EmployeePayslip',
            ForcastedPayroll: 'Payroll.PayrollProcess.ForcastedPayroll',
            PayrollBatchProcessing: 'Payroll.PayrollProcess.PayrollBatchProcessing',
            PayrollSummary: 'Payroll.PayrollProcess.PayrollSummary',
            FinalTaxProcessing: 'Payroll.PayrollProcess.FinalTaxProcessing',
            EmployeeYtd: 'Payroll.PayrollProcess.EmployeeYtd',
            TaxRefundPayable: 'Payroll.PayrollProcess.TaxRefundPayable',
            YearEndProcessing: 'Payroll.PayrollProcess.YearEndProcessing',
        },

        ManualEarnings: 'Payroll.ManualEarnings',

        SpecialBonusesProcess: {
            Root: 'Payroll.SpecialBonusesProcess',
            SpecialBonuses: 'Payroll.SpecialBonusesProcess.SpecialBonuses',
            SpecialBonusesPosting: 'Payroll.SpecialBonusesProcess.SpecialBonusesPosting',
            SpecialBonusesApproved: 'Payroll.SpecialBonusesProcess.SpecialBonusesApproved',
        },

        LeaveConversion: 'Payroll.LeaveConversion',
        ContributionPayment: 'Payroll.ContributionPayment',
        EmployeePayslipEmail: 'Payroll.EmployeePayslipEmail',

        SpecialProcess: {
            Root: 'Payroll.SpecialProcess',
            SpecialProcessInitialize: 'Payroll.SpecialProcess.SpecialProcessInitialize',
            SpecialProcessPayroll: 'Payroll.SpecialProcess.SpecialProcessPayroll',
        },

        AuthorityToDeduct: 'Payroll.AuthorityToDeduct',
        BonusIncentives: 'Payroll.BonusIncentives',
    },

    Reports: {
        Root: 'Reports',

        Hris: 'Reports.Hris',
        Payroll: 'Reports.Payroll',
        StatutoryDeductions: 'Reports.StatutoryDeductions',
        TimeKeeping: 'Reports.TimeKeeping',
        CustomizedReport: 'Reports.CustomizedReport',
        YearlyReport: 'Reports.YearlyReport',
        YearEnd: 'Reports.YearEnd',

        TextFiles: 'Reports.TextFiles',

        // * commented - some db/user use this structure
        // TextFiles: {
        //     Root: 'Reports.TextFiles',

        //     Pagibig: 'Reports.TextFiles.Pagibig',
        //     PagibigMCL: 'Reports.TextFiles.PagibigMCL',
        //     PhilhealthCSV: 'Reports.TextFiles.PhilhealthCSV',

        //     SSSFiles: {
        //         Root: 'Reports.TextFiles.SSSFiles',
        //         SSSContribution: 'Reports.TextFiles.SSSFiles.SSSContribution',
        //         SSSLoans: 'Reports.TextFiles.SSSFiles.SSSLoans',
        //     },
        // },

        SystemReports: 'Reports.SystemReports',
        SpecialBonuses: 'Reports.SpecialBonuses',
        NthMonth: 'Reports.NthMonth',
    },

    DataUpload: {
        Root: 'DataUpload',

        DataUploadEmploymentHistory: 'DataUpload.DataUploadEmploymentHistory',
        DataUpload13thMonth: 'DataUpload.DataUpload13thMonth',
        DataUploadFinalPayslip: 'DataUpload.DataUploadFinalPayslip',
        UploadPayslip: 'DataUpload.UploadPayslip',

        UploadTemplates: {
            Root: 'DataUpload.UploadTemplates',

            DataUploaddtrlogs: 'DataUpload.UploadTemplates.DataUploaddtrlogs',
            DataUploademployeepayslip: 'DataUpload.UploadTemplates.DataUploademployeepayslip',
            GeneralUpload: 'DataUpload.UploadTemplates.GeneralUpload',
            KioskUpload: 'DataUpload.UploadTemplates.KioskUpload',
            ApprovalSettingUpload: 'DataUpload.UploadTemplates.ApprovalSettingUpload',
            HrisUpload: 'DataUpload.UploadTemplates.HrisUpload',
            IdentityUpload: 'DataUpload.UploadTemplates.IdentityUpload',
            UsersUpload: 'DataUpload.UploadTemplates.UsersUpload',
            TimeKeepingUpload: 'DataUpload.UploadTemplates.TimeKeepingUpload',
            ContributionUpload: 'DataUpload.UploadTemplates.ContributionUpload',
        },
    },

    Resources: {
        Root: 'Resources',
        Dashboard: 'Resources.Dashboard',
        LearningCenter: 'Resources.LearningCenter',
        Recruitment: 'Resources.Recruitment',
    },

    OperationalAI: {
        Root: 'OperationalAI',
        Overview: 'OperationalAI.Overview',
        Alerts: 'OperationalAI.Alerts',
        Recommendations: 'OperationalAI.Recommendations',
        Trends: 'OperationalAI.Trends',
        MonitoringRuns: 'OperationalAI.MonitoringRuns',
        AlertHistory: 'OperationalAI.AlertHistory',
        Rules: 'OperationalAI.Rules',
        Settings: 'OperationalAI.Settings',
    },
} as const;

export const DEFAULT_MENUS = {
    SystemSettings: {
        show: true,
        Contribution: {
            show: false,
            Pagibig: {
                show: false,
            },
            Philhealth: {
                show: false,
            },
            SSS: {
                show: false,
            },
            Tax: {
                show: false,
            },
            YearTax: {
                show: false,
            },
        },
        General: {
            show: false,
            ApprovalSettings: {
                show: false,
                ApprovalStages: {
                    show: false,
                },
                ApprovalTemplates: {
                    show: false,
                },
            },
            CompanySettings: {
                show: false,
            },
            CostCenter: {
                show: false,
            },
            Holiday: {
                show: false,
            },
            CompanyHoliday: {
                show: false,
            },
            HouseBank: {
                show: false,
            },
            Users: {
                show: false,
                UserSetup: {
                    show: false,
                },
            },
            Authorization: {
                show: false,
                UserAuthorization: {
                    show: false,
                },
            },
            Signatories: {
                show: false,
            },
            GovernmentCompliance: {
                show: false,
                DOLE: {
                    show: false,
                    DoubleHolidaySetup: {
                        show: false,
                    },
                },
            },
            SpecialBonusType: {
                show: false,
            },
            Locations: {
                show: false,
            },
            Currency: {
                show: false,
            },
            Regions: {
                show: false,
            },
            RegionalDailyMinimumWage: {
                show: false,
            },
            PayrollJvMapping: {
                show: false,
            },
        },
        Hris: {
            show: true,
            Benefits: {
                show: false,
            },
            Biometrics: {
                show: true,
            },
            Department: {
                show: true,
            },
            Earnings: {
                show: true,
                EarningsSetup: {
                    show: true,
                },
                OTAllowance: {
                    show: true,
                },
                BonusIncentivesSetup: {
                    show: true,
                },
            },
            Deductions: {
                show: true,
            },
            EmploymentStatus: {
                show: true,
            },
            JobCategory: {
                show: true,
            },
            LeaveCreditManagement: {
                show: true,
            },
            LeaveSetup: {
                show: true,
            },
            Position: {
                show: true,
            },
            ContributionPayment: {
                show: false,
            },
            LeaveHandlerSetup: {
                show: true,
            },
            BiometricsDeviceFormat: {
                show: true,
            },
            Division: {
                show: true,
            },
            IdentityCustomFields: {
                show: true,
            },
            Training: {
                show: true,
            },
            ClearanceForm: {
                show: true,
            },
            IdentityRequiredFields: {
                show: true,
            },
            OrganizationStructure: {
                show: false,
                CompanyStructure: {
                    show: false,
                },
                OrganizationHierarchy: {
                    show: false,
                    BusinessUnit: {
                        show: false,
                    },
                    Department: {
                        show: false,
                    },
                    Division: {
                        show: false,
                    },
                    Teams: {
                        show: false,
                    },
                },
            },
            BiometricManagement: {
                show: true,
                BiometricsDeviceFormat: {
                    show: true,
                },
                Biometrics: {
                    show: true,
                },
                BiometricCards: {
                    show: true,
                },
            },
        },
        Payroll: {
            show: true,
            DoleSetup: {
                show: false,
            },
            PayrollConfiguration: {
                show: true,
            },
            PayrollGroup: {
                show: true,
            },
            PayrollPeriod: {
                show: true,
            },
            DeminimisSetup: {
                show: false,
            },
            Form2316Particulars: {
                show: false,
            },
            Form2316Items: {
                show: false,
            },
            AlphalistItems: {
                show: false,
            },
        },
        TimeKeeping: {
            show: true,
            LateConversion: {
                show: true,
            },
            ScheduleMaster: {
                show: true,
            },
            ScheduleShifts: {
                show: true,
            },
            UndertimeConversion: {
                show: true,
            },
            OverBreak: {
                show: true,
            },
        },
        Report: {
            show: true,
            CustomReport: {
                show: true,
            },
            ReportParticular: {
                show: true,
            },
        },
    },
    Hris: {
        show: true,
        PersonalInformation: {
            show: true,
            Identity: {
                show: false,
                BankAccounts: {
                    show: true,
                },
                Benefits: {
                    show: false,
                },
                Deductions: {
                    show: true,
                },
                Dependent: {
                    show: true,
                },
                Earnings: {
                    show: true,
                },
                Education: {
                    show: true,
                },
                EmployeeMovement: {
                    show: true,
                    status: {
                        show: true,
                    },
                    costCode: {
                        show: false,
                    },
                    departmentCode: {
                        show: false,
                    },
                    divisionCode: {
                        show: false,
                    },
                    positionCode: {
                        show: false,
                    },
                    jobCategoryCode: {
                        show: false,
                    },
                    laborCode: {
                        show: false,
                    },
                    vatRegistered: {
                        show: false,
                    },
                    rate: {
                        show: true,
                    },
                    dateEffective: {
                        show: true,
                    },
                    dateEnd: {
                        show: true,
                    },
                    rateType: {
                        show: true,
                    },
                    regionCode: {
                        show: true,
                    },
                    cola: {
                        show: true,
                    },
                    currency: {
                        show: true,
                    },
                    salaryIncreasePercent: {
                        show: true,
                    },
                    remarks: {
                        show: false,
                    },
                    allowance: {
                        show: true,
                    },
                },
                EmploymentHistory: {
                    show: true,
                },
                LeaveCredit: {
                    show: true,
                },
                LeaveLedger: {
                    show: true,
                },
                BiometricsInfo: {
                    show: true,
                },
                SeminarAttended: {
                    show: true,
                },
                UploadPictureESig: {
                    show: true,
                },
                PayrollInformation: {
                    show: true,
                },
                IdentityCustomFields: {
                    show: true,
                },
                Accountability: {
                    show: true,
                },
                MedicalRecords: {
                    show: true,
                },
                PersonalInformation: {
                    show: true,
                },
                Contacts: {
                    show: true,
                },
            },
        },
        HrisApproval: {
            show: true,
        },
        ChangeIdentityId: {
            show: true,
        },
        PeriodBatchUpdate: {
            show: true,
        },
        OrganizationStructure: {
            show: false,
            HomePage: {
                show: false,
            },
            OrganizationChart: {
                show: false,
            },
            AuditLogs: {
                show: false,
            },
        },
        TransferEmployee: {
            show: false,
        },
        PerformanceAppraisalForm: {
            show: false,
        },
    },
    TimeKeeping: {
        show: true,
        AttendanceGeneration: {
            show: false,
        },
        DTR: {
            show: true,
        },
        DTRBatchPosting: {
            show: true,
        },
        DTRBatchProcessing: {
            show: true,
        },
        PostedDTR: {
            show: true,
        },
        ScheduleTagging: {
            show: true,
        },
        ApplicationCancellation: {
            show: true,
        },
        // ? what for ? already in LeaveCreditManagement
        LeaveAccrual: {
            show: false,
        },
        LeaveReplenishment: {
            show: false,
        },
        // ?
        InitializeData: {
            show: true,
        },
        LeaveCreditManagement: {
            show: true,
            LeaveAccrual: {
                show: true,
            },
            LeaveReplenishment: {
                show: true,
            },
            EmployeeLeaveReset: {
                show: true,
            },
        },
        DTRAdjustmentBatchProcessing: {
            show: true,
        },
    },
    Payroll: {
        show: true,
        BankFileGeneration: {
            show: true,
        },
        FinalPayProcess: {
            show: true,
            FinalPayBatchProcessing: {
                show: true,
            },
            FinalPayslip: {
                show: true,
            },
        },
        NthMonthProcess: {
            show: true,
            EmployeeNthMonth: {
                show: true,
            },
            NthMonthBatchProcessing: {
                show: true,
            },
        },
        PayrollAdminProcess: {
            show: true,
            PayslipApprovalProcess: {
                show: true,
            },
            PayslipPostingProcess: {
                show: true,
            },
            FinalTaxClosing: {
                show: true,
            },
        },
        PayrollProcess: {
            show: true,
            UploadSummary: {
                show: true,
            },
            EmployeePayslip: {
                show: true,
            },
            ForcastedPayroll: {
                show: true,
            },
            PayrollBatchProcessing: {
                show: true,
            },
            PayrollSummary: {
                show: true,
            },
            FinalTaxProcessing: {
                show: true,
            },
            EmployeeYtd: {
                show: true,
            },
            TaxRefundPayable: {
                show: true,
            },
            YearEndProcessing: {
                show: true,
            },
        },
        ManualEarnings: {
            show: true,
        },
        SpecialBonusesProcess: {
            show: true,
            SpecialBonuses: {
                show: true,
            },
            SpecialBonusesPosting: {
                show: true,
            },
            SpecialBonusesApproved: {
                show: true,
            },
        },
        LeaveConversion: {
            show: true,
        },
        ContributionPayment: {
            show: true,
        },
        EmployeePayslipEmail: {
            show: false,
        },
        SpecialProcess: {
            show: true,
            SpecialProcessInitialize: {
                show: true,
            },
            SpecialProcessPayroll: {
                show: false,
            },
        },
        AuthorityToDeduct: {
            show: false,
        },
        BonusIncentives: {
            show: false,
        },
    },
    Reports: {
        show: false,
        Hris: {
            show: false,
        },
        Payroll: {
            show: false,
        },
        StatutoryDeductions: {
            show: false,
        },
        TimeKeeping: {
            show: false,
        },
        CustomizedReport: {
            show: false,
        },
        YearlyReport: {
            show: false,
        },
        YearEnd: {
            show: false,
        },
        TextFiles: {
            show: false,
        },
        // * commented - some db/user use this structure
        // TextFiles: {
        //     show: false,
        //     Pagibig: {
        //         show: false,
        //     },
        //     PagibigMCL: {
        //         show: false,
        //     },
        //     PhilhealthCSV: {
        //         show: false,
        //     },
        //     SSSFiles: {
        //         show: false,
        //         SSSContribution: {
        //             show: false,
        //         },
        //         SSSLoans: {
        //             show: false,
        //         },
        //     },
        // },
        SystemReports: {
            show: false,
        },
        SpecialBonuses: {
            show: false,
        },
        NthMonth: {
            show: false,
        },
    },
    DataUpload: {
        show: true,
        DataUploadEmploymentHistory: {
            show: true,
        },
        DataUpload13thMonth: {
            show: true,
        },
        DataUploadFinalPayslip: {
            show: true,
        },
        UploadPayslip: {
            show: false,
        },
        UploadTemplates: {
            show: true,
            DataUploaddtrlogs: {
                show: true,
            },
            DataUploademployeepayslip: {
                show: true,
            },
            GeneralUpload: {
                show: true,
            },
            KioskUpload: {
                show: true,
            },
            ApprovalSettingUpload: {
                show: true,
            },
            HrisUpload: {
                show: true,
            },
            IdentityUpload: {
                show: false,
            },
            UsersUpload: {
                show: true,
            },
            TimeKeepingUpload: {
                show: true,
            },
            ContributionUpload: {
                show: true,
            },
        },
    },
    Resources: {
        show: false,
        Dashboard: {
            show: false,
        },
        LearningCenter: {
            show: false,
        },
        Recruitment: {
            show: false,
        },
    },
};
