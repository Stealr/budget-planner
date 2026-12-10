import { createContext, useContext } from 'react';
import type { ApiRequest } from '../services/api/http';
import type { Session } from './session';

export type AuthContextValue = {
  session: Session | null;
  generation: number;
  reason: 'expired' | null;
  startSession: (session: Session) => void;
  endSession: (reason: 'expired' | 'logout') => void;
  request: ApiRequest;
};

export const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('AuthProvider is required');
  return context;
}
