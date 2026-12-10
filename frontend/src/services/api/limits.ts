import type { MonthlyLimit } from '../../limits/types';
import { LimitAddress } from '../../limits/types';
import type { ApiRequest } from './http';
export function getLimits(request: ApiRequest, month: string, signal?: AbortSignal) {
  return request<MonthlyLimit[]>(`v1/limits?month=${encodeURIComponent(month)}`, { signal });
}
export function setMonthlyLimit(
  request: ApiRequest,
  { categoryId, month, amount }: LimitAddress & { amount: number },
) {
  return request<MonthlyLimit>(`v1/limits/${categoryId}?month=${encodeURIComponent(month)}`, {
    method: 'PUT',
    body: JSON.stringify({ amount }),
  });
}
export function deleteMonthlyLimit(request: ApiRequest, { categoryId, month }: LimitAddress) {
  return request<void>(`v1/limits/${categoryId}?month=${encodeURIComponent(month)}`, {
    method: 'DELETE',
  });
}
