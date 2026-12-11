import { useQuery } from '@tanstack/react-query';

import { useAuth } from '../../contexts/auth/useAuth';
import { getDashboard } from '../../services/api/dashboard';
import type { DashboardFilter } from '../../types/dashboard';

export function useDashboard(filters: DashboardFilter, enabled: boolean) {
    const { session, generation } = useAuth();

    return useQuery({
        queryKey: ['Dashboard', generation, filters],
        queryFn: ({ signal }) => getDashboard(filters, signal),
        enabled: !!session && enabled,
    });
}
