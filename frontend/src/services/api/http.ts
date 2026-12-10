export class ApiError extends Error {
  constructor(
    public status: number | 'FETCH_ERROR' | 'CUSTOM_ERROR',
    public data?: unknown,
  ) {
    super('API request failed');
  }
}

export type ApiRequest = <T>(path: string, options?: RequestInit) => Promise<T>;

export async function fetchJson<T>(path: string, options: RequestInit): Promise<T> {
  const baseUrl = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/$/, '');
  let response: Response;
  try {
    response = await fetch(`${baseUrl}/${path}`, options);
  } catch (error) {
    if (options.signal?.aborted) throw error;
    throw new ApiError('FETCH_ERROR');
  }
  const text = await response.text();
  let data: unknown;
  try {
    data = text ? JSON.parse(text) : undefined;
  } catch {
    throw new ApiError(response.ok ? 'CUSTOM_ERROR' : response.status);
  }
  if (!response.ok) throw new ApiError(response.status, data);
  return data as T;
}
