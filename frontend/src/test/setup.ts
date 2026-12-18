import '@testing-library/jest-dom/vitest';
import { cleanup, configure } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { afterAll, afterEach, beforeAll, beforeEach } from 'vitest';

import { server } from './server';

configure({ asyncUtilTimeout: 3000 });

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));
beforeEach(() => {
    server.use(
        http.get('http://localhost:3000/api/v1/recurring-payments/reminders', () =>
            HttpResponse.json([]),
        ),
    );
});

afterEach(() => {
    cleanup();
    server.resetHandlers();
    sessionStorage.clear();
});
afterAll(() => server.close());
