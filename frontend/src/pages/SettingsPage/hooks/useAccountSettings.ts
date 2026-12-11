import { useEffect, useRef, useState } from 'react';

import { useAuth } from '../../../contexts/auth/useAuth';
import { deleteAccount } from '../../../services/api/account';
import { apiErrorMessage } from '../../../utils/apiError';

export function useAccountSettings() {
    const { endSession } = useAuth();

    const [open, setOpen] = useState(false);
    const [password, setPassword] = useState('');
    const [confirmed, setConfirmed] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const pending = useRef(false);
    const active = useRef(true);

    useEffect(() => {
        active.current = true;

        return () => {
            active.current = false;
        };
    }, []);

    function close() {
        if (pending.current) return;

        setOpen(false);
        setPassword('');
        setConfirmed(false);
        setError('');
    }

    async function remove() {
        if (pending.current) return;
        if (!password || !confirmed) {
            setError('Введите пароль и подтвердите удаление.');

            return;
        }

        pending.current = true;
        setBusy(true);
        setError('');

        try {
            await deleteAccount(password);

            if (active.current) endSession('logout');
        } catch (e) {
            if (active.current)
                setError(
                    apiErrorMessage(e, 'Не удалось удалить аккаунт.', {
                        401: 'Неверный текущий пароль.',
                    }),
                );
        } finally {
            pending.current = false;

            if (active.current) setBusy(false);
        }
    }

    return {
        open,
        setOpen,
        password,
        setPassword,
        confirmed,
        setConfirmed,
        busy,
        error,
        close,
        remove,
    };
}
