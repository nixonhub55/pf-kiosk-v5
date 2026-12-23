import { useEffect } from 'react';

export type InitRule<T> = {
    key: keyof T;
    options?: any[];
    defaultValue?: any;
    getValue?: (option: any) => any;
    enabled?: boolean;
};

type UseInitFiltersParams<T> = {
    values: T;
    setValues: React.Dispatch<React.SetStateAction<T>>;
    rules: InitRule<T>[];
};

export const useInitFilters = <T>({ setValues, rules }: UseInitFiltersParams<T>) => {
    useEffect(() => {
        setValues((prev) => {
            let changed = false;
            let updated = { ...prev };

            rules.forEach((rule) => {
                if (rule.enabled === false) return;

                const current = (prev as any)[rule.key];

                const hasOptions = Array.isArray(rule.options) && rule.options.length > 0;

                const hasDefault = rule.defaultValue !== undefined && rule.defaultValue !== null;

                if ((current === undefined || current === null || current === '') && (hasOptions || hasDefault)) {
                    let nextValue: any;

                    if (hasOptions) {
                        nextValue = rule.getValue ? rule.getValue(rule.options?.[0]) : rule.options?.[0];
                    } else {
                        nextValue = rule.defaultValue;
                    }

                    if (current !== nextValue) {
                        (updated as any)[rule.key] = nextValue;
                        changed = true;
                    }
                }
            });

            return changed ? updated : prev;
        });
    }, [rules, setValues]);
};
