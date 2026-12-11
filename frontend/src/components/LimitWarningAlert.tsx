import { Alert, AlertTitle, Typography } from '@mui/material';

import type { LimitWarning } from '../types/limits';
import { formatMoney } from '../utils/format';
import { formatMonth, formatPercent } from '../utils/month';

export default function LimitWarningAlert({
    warning,
    onClose,
}: {
    warning: LimitWarning;
    onClose?: () => void;
}) {
    return (
        <Alert
            severity={warning.level === 'EXCEEDED' ? 'error' : 'warning'}
            onClose={onClose}
            closeText="Закрыть предупреждение"
            sx={{ overflowWrap: 'anywhere' }}
        >
            <AlertTitle>
                {warning.level === 'EXCEEDED' ? 'Лимит превышен' : 'Достигнут порог 80% лимита'}
            </AlertTitle>
            <Typography component="div">
                {warning.categoryName} · {formatMonth(warning.month)}
            </Typography>
            <Typography component="div">
                Потрачено {formatMoney(warning.spentAmount)} из {formatMoney(warning.limitAmount)} (
                {formatPercent(warning.usagePercent)}).
            </Typography>
        </Alert>
    );
}
