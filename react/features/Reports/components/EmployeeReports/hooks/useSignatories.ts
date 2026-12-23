import { useEffect, useState } from 'react';

import toast from 'react-hot-toast';

import { getReportSignatoriesService } from '../services';
import type { SignatoryRow } from '../types';

/**
 * Loads the signatory list used by the BIR 2307 / 2316 report forms.
 */
export const useSignatories = () => {
    const [signatories, setSignatories] = useState<SignatoryRow[]>([]);
    const [fetching, setFetching] = useState(false);

    useEffect(() => {
        let active = true;

        const load = async () => {
            setFetching(true);

            try {
                const data = await getReportSignatoriesService();
                if (active) setSignatories(data.rows ?? []);
            } catch {
                if (active) toast.error('Failed to load signatories.');
            } finally {
                if (active) setFetching(false);
            }
        };

        load();

        return () => {
            active = false;
        };
    }, []);

    const options = signatories.map((signatory) => ({
        value: signatory.signatoriesCode,
        label: signatory.signatoriesName,
    }));

    return { signatories, options, fetching };
};
