import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../../auth/useAuth';
import {
  archiveCategory,
  createCategory,
  deleteCategory,
  getCategories,
  updateCategory,
} from '../../services/api/categories';
import { useResourceMutation } from './useResourceMutation';

const dependencies = ['Categories', 'Transactions', 'Dashboard', 'Limits'] as const;
export function useGetCategoriesQuery(includeArchived = false) {
  const { request, session, generation } = useAuth();
  return useQuery({
    queryKey: ['Categories', generation, includeArchived],
    queryFn: ({ signal }) => getCategories(request, includeArchived, signal),
    enabled: !!session,
  });
}
export function useCreateCategoryMutation() {
  return useResourceMutation(createCategory, ['Categories'], { refreshOnNotFound: false });
}
export function useUpdateCategoryMutation() {
  return useResourceMutation(updateCategory, dependencies);
}
export function useArchiveCategoryMutation() {
  return useResourceMutation(archiveCategory, dependencies);
}
export function useDeleteCategoryMutation() {
  return useResourceMutation(deleteCategory, dependencies);
}
