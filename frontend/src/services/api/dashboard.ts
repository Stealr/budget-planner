import type { Dashboard, DashboardFilter } from '../../types/dashboard';
import { apiClient } from '../apiClient';

export async function getDashboard(filters: DashboardFilter, signal?: AbortSignal) {
    const { data } = await apiClient.get<Dashboard>(
        `v1/dashboard?${new URLSearchParams(filters)}`,
        {
            signal,
        },
    );

    return data;
}
