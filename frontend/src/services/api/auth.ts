import { apiClient } from '../apiClient';
import { ApiError } from '../apiError';
import { isExpired, isSession, type Session } from '../sessionStore';

type Credentials = { email: string; password: string };
type RegisteredAccount = { id: number; email: string };

export class AuthError extends Error {
    constructor(public status: number | 'NETWORK_ERROR' | 'INVALID_RESPONSE') {
        super('Authentication request failed');
    }
}

async function request(path: 'login' | 'register', credentials: Credentials, signal: AbortSignal) {
    try {
        const { data } = await apiClient.post<unknown>(`v1/auth/${path}`, credentials, {
            signal,
            requiresAuth: false,
        });

        return data;
    } catch (error) {
        if (signal.aborted) throw error;
        if (error instanceof ApiError && typeof error.status === 'number')
            throw new AuthError(error.status);
        if (
            error instanceof ApiError &&
            (error.status === 'FETCH_ERROR' || error.status === 'TIMEOUT_ERROR')
        )
            throw new AuthError('NETWORK_ERROR');

        throw new AuthError('INVALID_RESPONSE');
    }
}

export async function login(credentials: Credentials, signal: AbortSignal): Promise<Session> {
    const result = await request('login', credentials, signal);

    if (!isSession(result) || isExpired(result)) throw new AuthError('INVALID_RESPONSE');

    return result;
}

export async function registerAccount(
    credentials: Credentials,
    signal: AbortSignal,
): Promise<RegisteredAccount> {
    const result = (await request(
        'register',
        credentials,
        signal,
    )) as Partial<RegisteredAccount> | null;

    if (!result || typeof result.id !== 'number' || typeof result.email !== 'string') {
        throw new AuthError('INVALID_RESPONSE');
    }

    return result as RegisteredAccount;
}

export function authErrorMessage(error: unknown, registration: boolean) {
    if (error instanceof AuthError) {
        if (error.status === 401) return 'Неверный email или пароль';
        if (error.status === 409 && registration) return 'Email уже занят';
        if (error.status === 400) return 'Проверьте email и пароль: сервер отклонил данные.';
        if (error.status === 'NETWORK_ERROR') {
            return 'Не удалось связаться с сервером. Проверьте соединение и попробуйте снова.';
        }
    }

    return 'Не удалось выполнить запрос. Попробуйте снова позже.';
}
