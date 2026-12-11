import { ThemeProvider } from '@mui/material';
import { QueryClient } from '@tanstack/react-query';
import { cleanup, render } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach } from 'vitest';

import App from '../app/App';
import AppProviders from '../app/Providers';
import { campusTheme } from '../app/theme';
import { persistSession } from '../services/sessionStore';

const clients: QueryClient[] = [];
afterEach(() => {
    cleanup();

    for (const client of clients.splice(0)) client.clear();
});

export function renderWorkspace(path: string) {
    persistSession({
        accessToken: 'workspace-test',
        tokenType: 'Bearer',
        expiresAt: new Date(Date.now() + 3_600_000).toISOString(),
    });
    const queryClient = new QueryClient({
        defaultOptions: {
            queries: { retry: false, gcTime: Infinity },
            mutations: { retry: false },
        },
    });
    clients.push(queryClient);
    const router = createMemoryRouter([{ path: '*', element: <App /> }], {
        initialEntries: [path],
    });

    return {
        queryClient,
        router,
        ...render(
            <AppProviders queryClient={queryClient}>
                <ThemeProvider theme={campusTheme}>
                    <RouterProvider router={router} />
                </ThemeProvider>
            </AppProviders>,
        ),
    };
}
