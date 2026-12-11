import { useQuery } from '@tanstack/react-query';

import { useAuth } from '../../contexts/auth/useAuth';
import { deleteMonthlyLimit, getLimits, setMonthlyLimit } from '../../services/api/limits';
import { useResourceMutation } from './useResourceMutation';

const dependencies = ['Limits', 'Dashboard'] as const;

export function useGetMonthlyLimitsQuery(month: string, enabled = true) {
    const { session, generation } = useAuth();

    return useQuery({
        queryKey: ['Limits', generation, month],
        queryFn: ({ signal }) => getLimits(month, signal),
        enabled: !!session && enabled,
    });
}

export function useSetMonthlyLimitMutation() {
    return useResourceMutation(setMonthlyLimit, dependencies);
}

export function useDeleteMonthlyLimitMutation() {
    return useResourceMutation(deleteMonthlyLimit, dependencies);
}
