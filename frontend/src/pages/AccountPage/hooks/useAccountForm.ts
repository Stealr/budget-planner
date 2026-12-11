import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useLocation, useNavigate } from 'react-router';

import { useAuth } from '../../../contexts/auth/useAuth';
import { authErrorMessage, login, registerAccount } from '../../../services/api/auth';
import { safeReturnTo } from './returnTo';
import { loginSchema, registrationSchema, type AccountFields } from './validation';

type AccountLocationState = { from?: unknown; email?: unknown; registered?: boolean };

export function useAccountForm(registration: boolean) {
    const location = useLocation();
    const navigate = useNavigate();

    const { session, reason, startSession } = useAuth();

    const request = useRef<AbortController | null>(null);
    const [error, setError] = useState('');

    const state = location.state as AccountLocationState | null;
    const from = safeReturnTo(state?.from);

    const {
        register,
        handleSubmit,
        formState: { errors, isSubmitting },
    } = useForm<AccountFields>({
        resolver: zodResolver(registration ? registrationSchema : loginSchema),
        defaultValues: { email: typeof state?.email === 'string' ? state.email : '', password: '' },
    });

    useEffect(() => {
        return () => request.current?.abort();
    }, []);

    async function submit(values: AccountFields) {
        request.current?.abort();

        const controller = new AbortController();
        request.current = controller;
        setError('');

        const credentials = { email: values.email.toLowerCase(), password: values.password };

        try {
            if (registration) {
                const account = await registerAccount(credentials, controller.signal);

                if (controller.signal.aborted) return;

                navigate('/login', {
                    replace: true,
                    state: { email: account.email, registered: true, from },
                });

                return;
            }

            const session = await login(credentials, controller.signal);

            if (controller.signal.aborted) return;

            startSession(session);
            navigate(from, { replace: true });
        } catch (error) {
            if (!controller.signal.aborted) setError(authErrorMessage(error, registration));
        }
    }

    return {
        session,
        reason,
        from,
        registered: state?.registered,
        register,
        handleSubmit,
        errors,
        isSubmitting,
        error,
        submit,
    };
}
