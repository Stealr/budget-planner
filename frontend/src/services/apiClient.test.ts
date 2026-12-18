import { AxiosError, type InternalAxiosRequestConfig } from 'axios';
import { http, HttpResponse } from 'msw';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { server } from '../test/server';
import {
    apiClient,
    cancelRequests,
    changeApiSession,
    initializeSession,
    onSessionExpired,
} from './apiClient';

const originalAdapter = apiClient.defaults.adapter;

beforeEach(() => {
    initializeSession({
        accessToken: 'test-token',
        tokenType: 'Bearer',
        expiresAt: new Date(Date.now() + 60_000).toISOString(),
    });
});
afterEach(() => {
    cancelRequests();
    initializeSession(null);
    apiClient.defaults.adapter = originalAdapter;
});

describe('shared Axios client', () => {
    it('uses one API prefix and adds the token only to protected requests', async () => {
        const headers: (string | null)[] = [];
        server.use(
            http.get('http://localhost:3000/api/v1/check', ({ request }) => {
                headers.push(request.headers.get('Authorization'));

                return HttpResponse.json({ ok: true });
            }),
        );
        await expect(apiClient.get('v1/check')).resolves.toMatchObject({ data: { ok: true } });
        await apiClient.get('v1/check', {
            requiresAuth: false,
            headers: { Authorization: 'Bearer unwanted' },
        });
        expect(headers).toEqual(['Bearer test-token', null]);
    });

    it('preserves the multipart boundary for PDF uploads', async () => {
        server.use(
            http.post('http://localhost:3000/api/v1/upload', async ({ request }) => {
                expect(request.headers.get('Content-Type')).toMatch(
                    /^multipart\/form-data; boundary=/,
                );
                const body = await request.text();
                expect(body).toContain('filename="statement.pdf"');
                expect(body).toContain('Content-Type: application/pdf');
                expect(body).toContain('test');

                return HttpResponse.json({ uploaded: true });
            }),
        );
        const body = new FormData();
        body.append('file', new File(['test'], 'statement.pdf', { type: 'application/pdf' }));
        await expect(apiClient.post('v1/upload', body)).resolves.toMatchObject({
            data: { uploaded: true },
        });
    });

    it('ends a session once when concurrent protected requests return 401', async () => {
        server.use(
            http.get(
                'http://localhost:3000/api/v1/check',
                () => new HttpResponse(null, { status: 401 }),
            ),
        );
        const expired = vi.fn(() => changeApiSession(null));
        const unsubscribe = onSessionExpired(expired);

        try {
            const results = await Promise.allSettled([
                apiClient.get('v1/check'),
                apiClient.get('v1/check'),
            ]);
            expect(results.every((result) => result.status === 'rejected')).toBe(true);
            expect(expired).toHaveBeenCalledTimes(1);
        } finally {
            unsubscribe();
        }
    });

    it('keeps an invalid account password as a form error', async () => {
        server.use(
            http.delete('http://localhost:3000/api/v1/account', () =>
                HttpResponse.json({ message: 'Invalid password' }, { status: 401 }),
            ),
        );
        const expired = vi.fn();
        const unsubscribe = onSessionExpired(expired);

        try {
            await expect(
                apiClient.delete('v1/account', { keepSessionOnInvalidPassword: true }),
            ).rejects.toMatchObject({ status: 401 });
            expect(expired).not.toHaveBeenCalled();
        } finally {
            unsubscribe();
        }
    });

    it.each([
        ['ERR_NETWORK', 'FETCH_ERROR'],
        ['ECONNABORTED', 'TIMEOUT_ERROR'],
        ['ETIMEDOUT', 'TIMEOUT_ERROR'],
        ['ERR_BAD_RESPONSE', 'CUSTOM_ERROR'],
    ])('normalizes %s without retaining request credentials', async (code, status) => {
        apiClient.defaults.adapter = (config: InternalAxiosRequestConfig) =>
            Promise.reject(new AxiosError('failed', code, config));
        const error: unknown = await apiClient
            .post('v1/check', { password: 'secret' })
            .catch((failure: unknown) => failure);
        expect(error).toMatchObject({ status });
        expect(JSON.stringify(error)).not.toContain('secret');
        expect(error).not.toHaveProperty('config');
    });
});
