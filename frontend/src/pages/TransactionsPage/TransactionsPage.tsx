import {
    Alert,
    Button,
    Card,
    CardContent,
    CircularProgress,
    Stack,
    TablePagination,
    Typography,
} from '@mui/material';
import { Link, Navigate } from 'react-router';

import ConfirmActionDialog from '../../components/ConfirmActionDialog';
import LimitWarningAlert from '../../components/LimitWarningAlert';
import MoneySummary from '../../components/MoneySummary';
import QueryFeedback from '../../components/QueryFeedback';
import { transactionPageSize } from '../../types/transactions';
import { apiErrorMessage } from '../../utils/apiError';
import { formatDate, formatMoney } from '../../utils/format';
import TransactionDialog from './components/TransactionDialog';
import TransactionFilters from './components/TransactionFilters';
import TransactionList from './components/TransactionList';
import { writeFilters } from './hooks/filters';
import { useTransactionsPage } from './hooks/useTransactionsPage';

export default function TransactionsPage() {
    const page = useTransactionsPage();

    const { editor } = page;

    return (
        <Stack spacing={3} sx={{ maxWidth: 1060, mx: 'auto' }}>
            <Stack
                direction={{ xs: 'column', sm: 'row' }}
                spacing={2}
                sx={{ justifyContent: 'space-between' }}
            >
                <Typography component="h1" variant="h1">
                    Операции
                </Typography>
                <Button component={Link} to="/transactions/import" variant="outlined">
                    Импорт PDF
                </Button>
                <Button variant="contained" onClick={() => page.setEditor({ transaction: null })}>
                    Добавить операцию
                </Button>
            </Stack>

            {page.notice && (
                <Alert severity="success" closeText="Закрыть" onClose={() => page.setNotice('')}>
                    {page.notice}
                </Alert>
            )}

            {page.warning && (
                <LimitWarningAlert warning={page.warning} onClose={() => page.setWarning(null)} />
            )}

            <QueryFeedback query={page.summary} label="Загрузка итогов" />

            {page.filters.success && page.summary.data && (
                <MoneySummary
                    values={[
                        ['Доходы', page.summary.data.income],
                        ['Расходы', page.summary.data.expenses],
                        ['Разница', page.summary.data.difference],
                    ]}
                />
            )}

            <TransactionFilters
                values={page.rawFilters}
                categories={page.categories.data ?? []}
                onApply={(fields) => page.setParams(writeFilters(page.params, fields))}
            />

            {!page.filters.success && (
                <Alert severity="error">
                    Некорректные фильтры в адресе. Исправьте их или сбросьте фильтры.
                </Alert>
            )}

            {page.categories.isError && (
                <Alert
                    severity="error"
                    action={
                        <Button onClick={() => void page.categories.refetch()}>Повторить</Button>
                    }
                >
                    Не удалось загрузить категории фильтра. История доступна по выбранным условиям.
                </Alert>
            )}

            {page.transactions.isError && (
                <Alert
                    severity="error"
                    action={
                        <Button onClick={() => void page.transactions.refetch()}>Повторить</Button>
                    }
                >
                    {apiErrorMessage(page.transactions.error, 'Не удалось загрузить операции.')}
                </Alert>
            )}

            {page.filters.success && page.transactions.isFetching && (
                <CircularProgress aria-label="Загрузка операций" size={24} />
            )}

            {page.correctingPage && (
                <Navigate
                    replace
                    to={{
                        pathname: page.location.pathname,
                        search: `?${page.correctedParams}`,
                        hash: page.location.hash,
                    }}
                />
            )}

            {page.filters.success && page.transactions.data && !page.correctingPage && (
                <Card aria-busy={page.transactions.isFetching}>
                    {page.transactions.data.content.length ? (
                        <TransactionList
                            transactions={page.transactions.data.content}
                            onEdit={(transaction) => page.setEditor({ transaction })}
                            onDelete={(transaction) => {
                                page.removal.reset();
                                page.setDeleting(transaction);
                            }}
                        />
                    ) : (
                        <CardContent>
                            {page.filtered
                                ? 'По выбранным фильтрам операций не найдено.'
                                : 'Операций пока нет. Добавьте первый доход или расход.'}
                        </CardContent>
                    )}
                    {page.transactions.data.totalElements > 0 && (
                        <TablePagination
                            component="div"
                            count={page.transactions.data.totalElements}
                            page={page.page}
                            rowsPerPage={transactionPageSize}
                            rowsPerPageOptions={[]}
                            labelDisplayedRows={({ from, to, count }) =>
                                `${from}–${to} из ${count}`
                            }
                            getItemAriaLabel={(type) =>
                                type === 'previous' ? 'Предыдущая страница' : 'Следующая страница'
                            }
                            onPageChange={(_, next) => page.changePage(next)}
                        />
                    )}
                </Card>
            )}

            {editor && (
                <TransactionDialog
                    transaction={editor.transaction}
                    onClose={() => page.setEditor(null)}
                    onSaved={(saved) => {
                        page.setWarning(
                            !editor.transaction && saved.type === 'EXPENSE'
                                ? (saved.limitWarning ?? null)
                                : null,
                        );

                        if (!editor.transaction) page.changePage(0);

                        page.setNotice(
                            editor.transaction
                                ? 'Операция сохранена.'
                                : 'Операция добавлена. В списке действуют выбранные фильтры.',
                        );
                        page.setEditor(null);
                    }}
                />
            )}

            {page.deleting && (
                <ConfirmActionDialog
                    title="Удалить операцию?"
                    label="Удалить"
                    destructive
                    busy={page.removal.isPending}
                    description={`${formatDate(page.deleting.transactionDate)}, ${page.deleting.categoryName || `категория #${page.deleting.categoryId}`}, ${formatMoney(page.deleting.amount)}. Операция исчезнет из истории и отчётов.`}
                    error={
                        page.removal.isError
                            ? apiErrorMessage(
                                  page.removal.error,
                                  'Не удалось удалить операцию. Попробуйте снова.',
                              )
                            : undefined
                    }
                    onClose={() => page.setDeleting(null)}
                    onConfirm={() => void page.confirmDelete()}
                />
            )}
        </Stack>
    );
}
