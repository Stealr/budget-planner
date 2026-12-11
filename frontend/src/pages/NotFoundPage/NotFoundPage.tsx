import { Button, Stack, Typography } from '@mui/material';
import { Link } from 'react-router';

export default function NotFoundPage() {
    return (
        <Stack spacing={3}>
            <Typography component="h1" variant="h1">
                Страница не найдена
            </Typography>
            <Typography>Проверьте адрес или вернитесь к обзору бюджета.</Typography>
            <Button component={Link} to="/">
                К дашборду
            </Button>
        </Stack>
    );
}
