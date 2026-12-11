import dayjs from 'dayjs';
import { useSearchParams } from 'react-router';
import { z } from 'zod';

import { useDashboard } from '../../../hooks/api/dashboard';

const schema = z
    .object({ dateFrom: z.iso.date(), dateTo: z.iso.date(), groupBy: z.enum(['DAY', 'WEEK']) })
    .refine((v) => v.dateFrom <= v.dateTo);

export function useDashboardPage() {
    const [params, setParams] = useSearchParams();

    const filters = {
        dateFrom: params.get('dateFrom') ?? dayjs().startOf('month').format('YYYY-MM-DD'),
        dateTo: params.get('dateTo') ?? dayjs().format('YYYY-MM-DD'),
        groupBy: params.get('groupBy') ?? 'DAY',
    };
    const parsed = schema.safeParse(filters);

    const query = useDashboard(
        parsed.success ? parsed.data : { dateFrom: '', dateTo: '', groupBy: 'DAY' },
        parsed.success,
    );

    function change(field: string, value: string) {
        const next = new URLSearchParams(params);
        next.set(field, value);
        setParams(next);
    }

    return { filters, valid: parsed.success, query, change };
}
