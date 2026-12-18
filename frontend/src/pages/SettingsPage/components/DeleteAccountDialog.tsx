import {
    Alert,
    Button,
    Checkbox,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    FormControlLabel,
    Stack,
    TextField,
} from '@mui/material';

type Props = {
    open: boolean;
    password: string;
    confirmed: boolean;
    busy: boolean;
    error: string;
    onClose: () => void;
    onDelete: () => Promise<void>;
    onPasswordChange: (value: string) => void;
    onConfirmedChange: (value: boolean) => void;
};

export default function DeleteAccountDialog({
    open,
    password,
    confirmed,
    busy,
    error,
    onClose,
    onDelete,
    onPasswordChange,
    onConfirmedChange,
}: Props) {
    return (
        <Dialog
            open={open}
            onClose={onClose}
            fullWidth
            maxWidth="xs"
            aria-labelledby="delete-account-title"
        >
            <DialogTitle id="delete-account-title">Удалить аккаунт?</DialogTitle>

            <DialogContent>
                <Stack spacing={2} sx={{ pt: 1 }}>
                    <Alert severity="warning">
                        Действие необратимо. Все сессии аккаунта завершатся.
                    </Alert>
                    <TextField
                        type="password"
                        autoComplete="current-password"
                        label="Текущий пароль"
                        value={password}
                        onChange={(e) => onPasswordChange(e.target.value)}
                        disabled={busy}
                    />
                    <FormControlLabel
                        label="Подтверждаю удаление аккаунта и данных"
                        control={
                            <Checkbox
                                checked={confirmed}
                                onChange={(_, checked) => onConfirmedChange(checked)}
                                disabled={busy}
                            />
                        }
                    />
                    {error && <Alert severity="error">{error}</Alert>}
                </Stack>
            </DialogContent>

            <DialogActions>
                <Button disabled={busy} onClick={onClose}>
                    Отмена
                </Button>
                <Button
                    color="error"
                    disabled={busy || !confirmed || !password}
                    onClick={() => void onDelete()}
                >
                    Удалить навсегда
                </Button>
            </DialogActions>
        </Dialog>
    );
}
