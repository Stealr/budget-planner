import { QueryClient } from '@tanstack/react-query';
import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { StrictMode, type ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import AppProviders from '../AppProviders';
import { useGetCategoriesQuery } from '../hooks/api/categories';

import { useNavigation } from '../navigation/useNavigation';
import { persistSession, type Session } from './session';
import SessionLifecycle from './SessionLifecycle';
import { useAuth } from './useAuth';

const clients: QueryClient[] = [];
afterEach(() => {
  cleanup();
  for (const client of clients.splice(0)) client.clear();
  vi.useRealTimers();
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
      let release!: (response: Response) => void;
      const previous = new Promise<Response>((resolve) => {
        release = resolve;
      });
      const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation((_url, options) => {
        if (new Headers(options?.headers).get('Authorization') === 'Bearer previous')
          return previous;
        return Promise.resolve(
          Response.json([{ id: 2, name: 'Current account', type: 'EXPENSE' }]),
        );
      });
      const { result } = renderHook(
        () => ({ auth: useAuth(), menu: useNavigation(), categories: useGetCategoriesQuery() }),
        { wrapper },
      );
      act(() => result.current.auth.startSession(session('previous')));
      await waitFor(() => expect(fetchMock).toHaveBeenCalled());
      const oldSignal = fetchMock.mock.calls[0][1]?.signal;
      act(() => result.current.menu.openMenu());
      expect(result.current.menu.menuOpen).toBe(true);
      act(() => result.current.auth.startSession(session('current')));
      expect(oldSignal?.aborted).toBe(true);
      expect(result.current.menu.menuOpen).toBe(false);
      await waitFor(() => expect(result.current.categories.data?.[0].name).toBe('Current account'));
      await act(async () => {
        release(
          Response.json(status === 200 ? [{ id: 1, name: 'Private previous data' }] : {}, {
            status,
          }),
        );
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
    let release!: (response: Response) => void;
    vi.spyOn(globalThis, 'fetch').mockImplementation(
      () =>
        new Promise<Response>((resolve) => {
          release = resolve;
        }),
    );
    const { result } = renderHook(() => useAuth(), { wrapper });
    let response!: Promise<unknown>;
    act(() => {
      response = result.current
        .request('v1/categories', { method: 'POST', body: JSON.stringify({ name: 'Private' }) })
        .catch((error: unknown) => error);
    });
    client.setQueryData(['Categories', 0], [{ name: 'Private' }]);
    act(() => result.current.endSession('logout'));
    await act(async () => {
      release(Response.json({ id: 1 }));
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
