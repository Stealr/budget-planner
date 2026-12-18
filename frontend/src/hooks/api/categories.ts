import { useQuery } from '@tanstack/react-query';

import { useAuth } from '../../contexts/auth/useAuth';
import {
    archiveCategory,
    createCategory,
    deleteCategory,
    getCategories,
    updateCategory,
} from '../../services/api/categories';
import { useResourceMutation } from './useResourceMutation';

const dependencies = [
    'Categories',
    'Transactions',
    'Dashboard',
    'Limits',
    'Payments',
    'Reminders',
] as const;

export function useGetCategoriesQuery(includeArchived = false) {
    const { session, generation } = useAuth();

    return useQuery({
        queryKey: ['Categories', generation, includeArchived],
        queryFn: ({ signal }) => getCategories(includeArchived, signal),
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
