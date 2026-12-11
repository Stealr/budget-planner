import { QueryClient } from '@tanstack/react-query';
import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { AxiosError, type InternalAxiosRequestConfig } from 'axios';
import { StrictMode, type ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import AppProviders from '../../app/Providers';
import { useGetCategoriesQuery } from '../../hooks/api/categories';
import { apiClient } from '../../services/apiClient';
import { persistSession, type Session } from '../../services/sessionStore';
import { useNavigation } from '../navigation/useNavigation';
import SessionLifecycle from './SessionLifecycle';
import { useAuth } from './useAuth';

const clients: QueryClient[] = [];
const originalAdapter = apiClient.defaults.adapter;
afterEach(() => {
    cleanup();

    for (const client of clients.splice(0)) client.clear();

    vi.useRealTimers();
    apiClient.defaults.adapter = originalAdapter;
});

function session(token: string): Session {
    return {
        accessToken: token,
        tokenType: 'Bearer',
        expiresAt: new Date(Date.now() + 60_000).toISOString(),
    };
}

function setup() {
    const client = new QueryClient({
        defaultOptions: { queries: { retry: false, gcTime: Infinity } },
    });
    clients.push(client);
    const wrapper = ({ children }: { children: ReactNode }) => (
        <StrictMode>
            <AppProviders queryClient={client}>
                <SessionLifecycle />
                {children}
            </AppProviders>
        </StrictMode>
    );

    return { client, wrapper };
}

describe('context session and query isolation', () => {
    it.each([200, 401])(
        'ignores a late %i from the previous account and resets the mobile menu',
        async (status) => {
            const { client, wrapper } = setup();
            let release!: () => void;
            const previous = new Promise<void>((resolve) => {
                release = resolve;
            });
            const adapter = vi.fn(async (config: InternalAxiosRequestConfig) => {
                if (config.headers.get('Authorization') === 'Bearer previous') {
                    await previous;
                    const response = {
                        data: [{ id: 1, name: 'Private previous data' }],
                        status,
                        statusText: '',
                        headers: {},
                        config,
                    };

                    if (status === 401)
                        throw new AxiosError(
                            'Unauthorized',
                            'ERR_BAD_REQUEST',
                            config,
                            undefined,
                            response,
                        );

                    return response;
                }

                return {
                    data: [{ id: 2, name: 'Current account', type: 'EXPENSE' }],
                    status: 200,
                    statusText: '',
                    headers: {},
                    config,
                };
            });
            apiClient.defaults.adapter = adapter;
            const { result } = renderHook(
                () => ({
                    auth: useAuth(),
                    menu: useNavigation(),
                    categories: useGetCategoriesQuery(),
                }),
                { wrapper },
            );
            act(() => result.current.auth.startSession(session('previous')));
            await waitFor(() => expect(adapter).toHaveBeenCalled());
            const oldSignal = adapter.mock.calls[0][0].signal;
            act(() => result.current.menu.openMenu());
            expect(result.current.menu.menuOpen).toBe(true);
            act(() => result.current.auth.startSession(session('current')));
            expect(oldSignal?.aborted).toBe(true);
            expect(result.current.menu.menuOpen).toBe(false);
            await waitFor(() =>
                expect(result.current.categories.data?.[0].name).toBe('Current account'),
            );
            await act(async () => {
                release();
                await previous;
            });
            expect(result.current.auth.session?.accessToken).toBe('current');
            expect(result.current.categories.data?.[0].name).toBe('Current account');
            expect(JSON.stringify(client.getQueryData(['Categories', 2, false]))).not.toContain(
                'Private previous data',
            );
            expect(client.getQueryData(['Categories', 1, false])).toBeUndefined();
        },
    );

    it('aborts an in-flight write on logout and rejects its late success', async () => {
        persistSession(session('previous'));
        const { client, wrapper } = setup();
        let release!: () => void;
        const pending = new Promise<void>((resolve) => {
            release = resolve;
        });
        const adapter = vi.fn(async (config: InternalAxiosRequestConfig) => {
            await pending;

            return { data: { id: 1 }, status: 200, statusText: '', headers: {}, config };
        });
        apiClient.defaults.adapter = adapter;
        const { result } = renderHook(() => useAuth(), { wrapper });
        const response = apiClient
            .post('v1/categories', { name: 'Private' })
            .catch((error: unknown) => error);
        await waitFor(() => expect(adapter).toHaveBeenCalled());
        client.setQueryData(['Categories', 0], [{ name: 'Private' }]);
        act(() => result.current.endSession('logout'));
        expect(adapter.mock.calls[0][0].signal?.aborted).toBe(true);
        await act(async () => {
            release();
        });
        expect(await response).toMatchObject({ status: 'CUSTOM_ERROR' });
        expect(result.current.session).toBeNull();
        expect(client.getQueryCache().getAll()).toEqual([]);
    });

    it('expires the session on schedule and clears private cached data', () => {
        vi.useFakeTimers();
        persistSession(session('expiring'));
        const { client, wrapper } = setup();
        const { result } = renderHook(() => useAuth(), { wrapper });
        client.setQueryData(['Categories', 0], [{ name: 'Private' }]);
        act(() => vi.advanceTimersByTime(60_001));
        expect(result.current.session).toBeNull();
        expect(result.current.reason).toBe('expired');
        expect(client.getQueryCache().getAll()).toEqual([]);
        expect(sessionStorage.length).toBe(0);
    });
});
