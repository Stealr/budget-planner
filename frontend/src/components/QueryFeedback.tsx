import { Alert, Button, CircularProgress } from '@mui/material';

import { apiErrorMessage } from '../utils/apiError';

type QueryState = { isFetching: boolean; isError: boolean; error: unknown; refetch: () => unknown };

export default function QueryFeedback({
    query,
    label = 'Загрузка данных',
}: {
    query: QueryState;
    label?: string;
}) {
    if (query.isError)
        return (
            <Alert
                severity="error"
                action={<Button onClick={() => query.refetch()}>Повторить</Button>}
            >
                {apiErrorMessage(query.error, 'Не удалось загрузить данные.')}
            </Alert>
        );
    if (query.isFetching) return <CircularProgress size={24} aria-label={label} />;

    return null;
}
