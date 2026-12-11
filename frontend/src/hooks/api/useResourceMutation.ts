import { useMutation, useQueryClient } from '@tanstack/react-query';

import { apiErrorStatus } from '../../utils/apiError';

export type Resource =
    'Categories' | 'Transactions' | 'Dashboard' | 'Limits' | 'Goals' | 'Payments' | 'Reminders';

export function useInvalidateResources() {
    const client = useQueryClient();

    return (resources: readonly Resource[]) =>
        Promise.all(
            resources.map((resource) => client.invalidateQueries({ queryKey: [resource] })),
        );
}

export function useResourceMutation<Result, Input>(
    perform: (variables: Input) => Promise<Result>,
    resources: readonly Resource[],
    options: { refreshOnNotFound?: boolean } = {},
) {
    const invalidate = useInvalidateResources();

    return useMutation({
        mutationFn: (variables: Input) => perform(variables),
        onSuccess: () => {
            void invalidate(resources);
        },
        onError: (error) => {
            if (options.refreshOnNotFound !== false && apiErrorStatus(error) === 404)
                void invalidate(resources);
        },
    });
}
