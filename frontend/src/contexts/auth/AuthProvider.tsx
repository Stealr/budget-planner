import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useState, type ReactNode } from 'react';

import {
    cancelRequests,
    changeApiSession,
    initializeSession,
    onSessionExpired,
} from '../../services/apiClient';
import { persistSession, readSession, type Session } from '../../services/sessionStore';
import { AuthContext } from './useAuth';

type AuthState = { session: Session | null; generation: number; reason: 'expired' | null };

export default function AuthProvider({ children }: { children: ReactNode }) {
    const queryClient = useQueryClient();

    const [state, setState] = useState<AuthState>(() => ({
        ...initializeSession(readSession()),
        reason: null,
    }));

    const changeSession = useCallback(
        (session: Session | null, reason: AuthState['reason']) => {
            const next = changeApiSession(session);

            void queryClient.cancelQueries();
            queryClient.clear();

            persistSession(session);
            setState({ ...next, reason });
        },
        [queryClient],
    );

    useEffect(() => {
        const unsubscribe = onSessionExpired(() => changeSession(null, 'expired'));

        return () => {
            unsubscribe();
            cancelRequests();
        };
    }, [changeSession]);

    function startSession(session: Session) {
        changeSession(session, null);
    }

    function endSession(reason: 'expired' | 'logout') {
        changeSession(null, reason === 'expired' ? 'expired' : null);
    }

    return <AuthContext value={{ ...state, startSession, endSession }}>{children}</AuthContext>;
}
