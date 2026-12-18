import { useEffect } from 'react';

import { useAuth } from './useAuth';

export default function SessionLifecycle() {
    const { session, endSession } = useAuth();

    useEffect(() => {
        if (!session) return;

        let timer: ReturnType<typeof setTimeout>;
        const checkExpiry = () => {
            clearTimeout(timer);
            const remaining = Date.parse(session.expiresAt) - Date.now();

            if (remaining <= 0) endSession('expired');
            else timer = setTimeout(checkExpiry, Math.min(remaining, 2_147_483_647));
        };
        checkExpiry();
        window.addEventListener('focus', checkExpiry);
        document.addEventListener('visibilitychange', checkExpiry);

        return () => {
            clearTimeout(timer);
            window.removeEventListener('focus', checkExpiry);
            document.removeEventListener('visibilitychange', checkExpiry);
        };
    }, [session, endSession]);

    return null;
}
