import { isExpired, type Session } from '../../auth/session';
import { ApiError, fetchJson } from './http';

type SessionState = { session: Session | null; generation: number };

export class SessionClient {
  private state: SessionState;
  private pendingRequests = new Set<AbortController>();

  constructor(session: Session | null) {
    this.state = { session, generation: 0 };
  }

  getState() {
    return this.state;
  }

  changeSession(session: Session | null) {
    this.state = { session, generation: this.state.generation + 1 };
    this.cancelRequests();
  }

  cancelRequests() {
    for (const controller of this.pendingRequests) controller.abort();
    this.pendingRequests.clear();
  }

  private checkSession(requestSession: SessionState) {
    if (this.state !== requestSession) throw new ApiError('CUSTOM_ERROR');
  }

  async request<T>(path: string, options: RequestInit = {}): Promise<T> {
    const requestSession = this.state;
    const session = requestSession.session;
    if (!session || isExpired(session)) throw new ApiError(401);

    const controller = new AbortController();
    this.pendingRequests.add(controller);
    const signal = options.signal
      ? AbortSignal.any([options.signal, controller.signal])
      : controller.signal;
    const headers = new Headers(options.headers);
    headers.set('Authorization', `Bearer ${session.accessToken}`);
    if (options.body && !(options.body instanceof FormData)) {
      headers.set('Content-Type', 'application/json');
    }

    try {
      const data = await fetchJson<T>(path, { ...options, headers, signal });
      this.checkSession(requestSession);
      signal.throwIfAborted();
      return data;
    } catch (error) {
      this.checkSession(requestSession);
      throw error;
    } finally {
      this.pendingRequests.delete(controller);
    }
  }
}
