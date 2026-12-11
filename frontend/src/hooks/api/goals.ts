import { useQuery } from '@tanstack/react-query';

import { useAuth } from '../../contexts/auth/useAuth';
import { contributeGoal, createGoal, getGoals } from '../../services/api/goals';
import { useResourceMutation } from './useResourceMutation';

export function useGoals() {
    const { session, generation } = useAuth();

    return useQuery({
        queryKey: ['Goals', generation],
        queryFn: ({ signal }) => getGoals(signal),
        enabled: !!session,
    });
}

export function useCreateGoal() {
    return useResourceMutation(createGoal, ['Goals']);
}

export function useContributeGoal() {
    return useResourceMutation(contributeGoal, ['Goals', 'Dashboard']);
}
