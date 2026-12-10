import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useState, type ReactNode } from 'react';
import { ApiError } from '../services/api/http';
import { SessionClient } from '../services/api/SessionClient';
import { persistSession, readSession, type Session } from './session';
import { AuthContext } from './useAuth';

type LogoutReason = 'expired' | 'logout';
type AuthState = { session: Session | null; generation: number; reason: 'expired' | null };

export default function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [sessionClient] = useState(() => new SessionClient(readSession()));
  const [state, setState] = useState<AuthState>(() => ({
    ...sessionClient.getState(),
    reason: null,
  }));

  useEffect(() => {
    return () => sessionClient.cancelRequests();
  }, [sessionClient]);

  function changeSession(session: Session | null, reason: AuthState['reason']) {
    sessionClient.changeSession(session);
    void queryClient.cancelQueries();
    queryClient.clear();
    persistSession(session);
    setState({ ...sessionClient.getState(), reason });
  }

  function startSession(session: Session) {
    changeSession(session, null);
  }

  function endSession(reason: LogoutReason) {
    changeSession(null, reason === 'expired' ? 'expired' : null);
  }

  async function request<T>(path: string, options?: RequestInit): Promise<T> {
    const requestSession = sessionClient.getState();
    try {
      return await sessionClient.request<T>(path, options);
    } catch (error) {
      if (
        error instanceof ApiError &&
        error.status === 401 &&
        sessionClient.getState() === requestSession
      ) {
        endSession('expired');
      }
      throw error;
    }
  }

  return (
    <AuthContext value={{ ...state, startSession, endSession, request }}>{children}</AuthContext>
  );
}
