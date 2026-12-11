import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';

import AuthProvider from '../contexts/auth/AuthProvider';
import { useAuth } from '../contexts/auth/useAuth';
import NavigationProvider from '../contexts/navigation/NavigationProvider';

function SessionScope({ children }: { children: ReactNode }) {
    const { generation } = useAuth();

    return <NavigationProvider key={generation}>{children}</NavigationProvider>;
}

export default function AppProviders({
    children,
    queryClient,
}: {
    children: ReactNode;
    queryClient?: QueryClient;
}) {
    const [client] = useState(
        () =>
            queryClient ??
            new QueryClient({
                defaultOptions: {
                    queries: { retry: false, staleTime: 30_000 },
                    mutations: { retry: false },
                },
            }),
    );

    return (
        <QueryClientProvider client={client}>
            <AuthProvider>
                <SessionScope>{children}</SessionScope>
            </AuthProvider>
        </QueryClientProvider>
    );
}
