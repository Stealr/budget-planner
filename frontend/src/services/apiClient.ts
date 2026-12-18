import axios, { type InternalAxiosRequestConfig } from 'axios';

import { ApiError } from './apiError';
import { isExpired, type Session } from './sessionStore';

declare module 'axios' {
    interface AxiosRequestConfig {
        requiresAuth?: boolean;
        keepSessionOnInvalidPassword?: boolean;
    }
}

type SessionState = { session: Session | null; generation: number };
type PendingRequest = { state: SessionState | null; controller: AbortController };

let sessionState: SessionState = { session: null, generation: 0 };
const requests = new WeakMap<InternalAxiosRequestConfig, PendingRequest>();
const controllers = new Set<AbortController>();
const expiryListeners = new Set<() => void>();

export const apiClient = axios.create({
    baseURL: (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/$/, ''),
    timeout: 30_000,
    responseType: 'json',
    transitional: { silentJSONParsing: false },
});

export function cancelRequests() {
    for (const controller of controllers) controller.abort();

    controllers.clear();
}

export function initializeSession(session: Session | null) {
    cancelRequests();
    sessionState = { session, generation: 0 };

    return sessionState;
}

export function changeApiSession(session: Session | null) {
    sessionState = { session, generation: sessionState.generation + 1 };
    cancelRequests();

    return sessionState;
}

export function onSessionExpired(listener: () => void) {
    expiryListeners.add(listener);

    return () => {
        expiryListeners.delete(listener);
    };
}

function expireSession() {
    for (const listener of expiryListeners) listener();
}

function finishRequest(config?: InternalAxiosRequestConfig) {
    if (!config) return;

    const pending = requests.get(config);

    if (!pending) return;

    controllers.delete(pending.controller);
    requests.delete(config);

    if (pending.state && pending.state !== sessionState) throw new ApiError('CUSTOM_ERROR');
    if (pending.controller.signal.aborted) throw new ApiError('CUSTOM_ERROR');

    return pending;
}

apiClient.interceptors.request.use((config) => {
    const protectedRequest = config.requiresAuth !== false;
    const snapshot = sessionState;

    if (protectedRequest) {
        if (!snapshot.session || isExpired(snapshot.session)) {
            if (snapshot.session) expireSession();

            throw new ApiError(401);
        }

        config.headers.set('Authorization', `Bearer ${snapshot.session.accessToken}`);
    } else {
        config.headers.delete('Authorization');
    }

    const controller = new AbortController();
    config.signal = config.signal
        ? AbortSignal.any([config.signal as AbortSignal, controller.signal])
        : controller.signal;

    if (config.data instanceof FormData) config.headers.delete('Content-Type');

    controllers.add(controller);
    requests.set(config, { state: protectedRequest ? snapshot : null, controller });

    return config;
});

apiClient.interceptors.response.use(
    (response) => {
        finishRequest(response.config);

        return response;
    },
    (error: unknown) => {
        if (error instanceof ApiError) throw error;
        if (!axios.isAxiosError(error)) throw new ApiError('CUSTOM_ERROR');

        const pending = finishRequest(error.config);
        const status = error.response?.status;
        const data: unknown = error.response?.data;
        const invalidPassword =
            data &&
            typeof data === 'object' &&
            'message' in data &&
            data.message === 'Invalid password';

        if (
            status === 401 &&
            pending?.state &&
            !(error.config?.keepSessionOnInvalidPassword && invalidPassword)
        )
            expireSession();

        if (status) throw new ApiError(status, data);
        if (axios.isCancel(error)) throw new ApiError('CUSTOM_ERROR');
        if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT')
            throw new ApiError('TIMEOUT_ERROR');
        if (error.code === 'ERR_BAD_RESPONSE') throw new ApiError('CUSTOM_ERROR');

        throw new ApiError('FETCH_ERROR');
    },
);
