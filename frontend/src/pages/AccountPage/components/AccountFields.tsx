import { TextField } from '@mui/material';
import type { FieldErrors, UseFormRegister } from 'react-hook-form';

import type { AccountFields as Fields } from '../hooks/validation';

type Props = {
    registration: boolean;
    disabled: boolean;
    register: UseFormRegister<Fields>;
    errors: FieldErrors<Fields>;
};

export default function AccountFields({ registration, disabled, register, errors }: Props) {
    return (
        <>
            <TextField
                id="account-email"
                label="Email"
                type="email"
                autoComplete="username"
                autoFocus
                required
                disabled={disabled}
                {...register('email')}
                error={!!errors.email}
                helperText={errors.email?.message}
            />
            <TextField
                id="account-password"
                label="Пароль"
                type="password"
                autoComplete={registration ? 'new-password' : 'current-password'}
                required
                disabled={disabled}
                {...register('password')}
                error={!!errors.password}
                helperText={
                    errors.password?.message ??
                    (registration ? 'От 8 символов, до 72 байт UTF-8' : undefined)
                }
            />
        </>
    );
}
