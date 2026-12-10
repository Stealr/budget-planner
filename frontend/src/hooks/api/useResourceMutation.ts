import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../../auth/useAuth';
import type { ApiRequest } from '../../services/api/http';
import { apiErrorStatus } from '../../shared/apiError';

export type Resource = 'Categories' | 'Transactions' | 'Dashboard' | 'Limits';

export function useInvalidateResources() {
  const client = useQueryClient();
  return (resources: readonly Resource[]) =>
    Promise.all(resources.map((resource) => client.invalidateQueries({ queryKey: [resource] })));
}

export function useResourceMutation<Result, Input>(
  perform: (request: ApiRequest, variables: Input) => Promise<Result>,
  resources: readonly Resource[],
  options: { refreshOnNotFound?: boolean } = {},
) {
  const { request } = useAuth();
  const invalidate = useInvalidateResources();
  return useMutation({
    mutationFn: (variables: Input) => perform(request, variables),
    onSuccess: () => {
      void invalidate(resources);
    },
    onError: (error) => {
      if (options.refreshOnNotFound !== false && apiErrorStatus(error) === 404)
        void invalidate(resources);
    },
  });
}
