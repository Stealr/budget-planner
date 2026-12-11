import { Category, CategoryInput } from '../../types/categories';
import { apiClient } from '../apiClient';

export async function getCategories(includeArchived: boolean, signal?: AbortSignal) {
    const { data } = await apiClient.get<Category[]>(
        `v1/categories?includeArchived=${includeArchived}`,
        { signal },
    );

    return data;
}

export async function createCategory(body: CategoryInput) {
    const { data } = await apiClient.post<Category>('v1/categories', body);

    return data;
}

export async function updateCategory({ id, body }: { id: number; body: CategoryInput }) {
    const { data } = await apiClient.put<Category>(`v1/categories/${id}`, body);

    return data;
}

export async function archiveCategory(id: number) {
    const { data } = await apiClient.patch<void>(`v1/categories/${id}/archive`, undefined);

    return data;
}

export async function deleteCategory(id: number) {
    const { data } = await apiClient.delete<void>(`v1/categories/${id}`);

    return data;
}
