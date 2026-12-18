import type { MonthlyLimit } from '../../types/limits';
import { LimitAddress } from '../../types/limits';
import { apiClient } from '../apiClient';

export async function getLimits(month: string, signal?: AbortSignal) {
    const { data } = await apiClient.get<MonthlyLimit[]>(
        `v1/limits?month=${encodeURIComponent(month)}`,
        { signal },
    );

    return data;
}

export async function setMonthlyLimit({
    categoryId,
    month,
    amount,
}: LimitAddress & { amount: number }) {
    const { data } = await apiClient.put<MonthlyLimit>(
        `v1/limits/${categoryId}?month=${encodeURIComponent(month)}`,
        { amount },
    );

    return data;
}

export async function deleteMonthlyLimit({ categoryId, month }: LimitAddress) {
    const { data } = await apiClient.delete<void>(
        `v1/limits/${categoryId}?month=${encodeURIComponent(month)}`,
    );

    return data;
}
