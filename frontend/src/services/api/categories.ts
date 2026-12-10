import { Category, CategoryInput } from '../../categories/types';
import type { ApiRequest } from './http';

export function getCategories(request: ApiRequest, includeArchived: boolean, signal?: AbortSignal) {
  return request<Category[]>(`v1/categories?includeArchived=${includeArchived}`, { signal });
}
export function createCategory(request: ApiRequest, body: CategoryInput) {
  return request<Category>('v1/categories', { method: 'POST', body: JSON.stringify(body) });
}
export function updateCategory(
  request: ApiRequest,
  { id, body }: { id: number; body: CategoryInput },
) {
  return request<Category>(`v1/categories/${id}`, { method: 'PUT', body: JSON.stringify(body) });
}
export function archiveCategory(request: ApiRequest, id: number) {
  return request<void>(`v1/categories/${id}/archive`, { method: 'PATCH' });
}
export function deleteCategory(request: ApiRequest, id: number) {
  return request<void>(`v1/categories/${id}`, { method: 'DELETE' });
}
