import { Button, Stack, Typography } from '@mui/material';

import DeleteAccountDialog from './components/DeleteAccountDialog';
import { useAccountSettings } from './hooks/useAccountSettings';

export default function SettingsPage() {
    const page = useAccountSettings();

    return (
        <Stack spacing={3} sx={{ maxWidth: 800, mx: 'auto' }}>
            <Typography component="h1" variant="h1">
                Настройки аккаунта
            </Typography>
            <Typography>
                Удаление аккаунта удаляет операции, категории, лимиты, цели, регулярные платежи и
                данные импорта из активного хранилища. Данные в резервных копиях сохраняются до
                истечения их срока хранения, не более 30 дней с создания копии.
            </Typography>
            <Button color="error" variant="outlined" onClick={() => page.setOpen(true)}>
                Удалить аккаунт
            </Button>

            <DeleteAccountDialog
                open={page.open}
                password={page.password}
                confirmed={page.confirmed}
                busy={page.busy}
                error={page.error}
                onClose={page.close}
                onDelete={page.remove}
                onPasswordChange={page.setPassword}
                onConfirmedChange={page.setConfirmed}
            />
        </Stack>
    );
}
