import { Alert, Box, Button, Card, CardContent, Stack, Typography } from '@mui/material';
import { Link, Navigate } from 'react-router';

import AccountFields from './components/AccountFields';
import { useAccountForm } from './hooks/useAccountForm';

export default function AccountPage({ registration = false }: { registration?: boolean }) {
    const form = useAccountForm(registration);

    if (form.session) return <Navigate to={form.from} replace />;

    return (
        <Box
            component="main"
            sx={{ minHeight: '100dvh', display: 'grid', placeItems: 'center', p: 2 }}
        >
            <Card sx={{ width: '100%', maxWidth: 420 }}>
                <CardContent>
                    <Stack
                        component="form"
                        noValidate
                        onSubmit={(event) => void form.handleSubmit(form.submit)(event)}
                        spacing={2}
                    >
                        <Typography variant="overline" color="primary.main">
                            СтудБюджет
                        </Typography>
                        <Typography component="h1" variant="h1">
                            {registration ? 'Создать аккаунт' : 'Вход'}
                        </Typography>
                        {!registration && form.registered && (
                            <Alert severity="success">
                                Аккаунт создан. Войдите с вашим паролем.
                            </Alert>
                        )}
                        {!registration && form.reason === 'expired' && (
                            <Alert severity="info">Сессия истекла. Войдите снова.</Alert>
                        )}
                        {form.error && <Alert severity="error">{form.error}</Alert>}
                        <AccountFields
                            registration={registration}
                            disabled={form.isSubmitting}
                            register={form.register}
                            errors={form.errors}
                        />
                        <Button type="submit" variant="contained" disabled={form.isSubmitting}>
                            {form.isSubmitting
                                ? 'Отправка…'
                                : registration
                                  ? 'Создать аккаунт'
                                  : 'Войти'}
                        </Button>
                        <Button
                            component={Link}
                            to={registration ? '/login' : '/register'}
                            state={{ from: form.from }}
                            disabled={form.isSubmitting}
                        >
                            {registration ? 'Перейти ко входу' : 'Зарегистрироваться'}
                        </Button>
                    </Stack>
                </CardContent>
            </Card>
        </Box>
    );
}
