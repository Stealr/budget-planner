import type { Contribution, Goal, GoalInput } from '../../types/goals';
import { apiClient } from '../apiClient';

export async function getGoals(signal?: AbortSignal) {
    const { data } = await apiClient.get<Goal[]>('v1/goals', { signal });

    return data;
}

export async function createGoal(body: GoalInput) {
    const { data } = await apiClient.post<Goal>('v1/goals', body);

    return data;
}

export async function contributeGoal({ goalId, requestId, amount }: Contribution) {
    const { data } = await apiClient.put<Goal>(`v1/goals/${goalId}/contributions/${requestId}`, {
        amount,
    });

    return data;
}
