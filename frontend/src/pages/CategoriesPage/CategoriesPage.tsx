import ArchiveOutlinedIcon from '@mui/icons-material/ArchiveOutlined';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlined';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import {
    Alert,
    Button,
    Card,
    CardContent,
    Chip,
    CircularProgress,
    FormControlLabel,
    IconButton,
    List,
    ListItem,
    ListItemText,
    Stack,
    Switch,
    Typography,
} from '@mui/material';

import ConfirmActionDialog from '../../components/ConfirmActionDialog';
import { apiErrorMessage, apiErrorStatus } from '../../utils/apiError';
import { categoryTypeLabels } from '../../utils/format';
import CategoryDialog from './components/CategoryDialog';
import { useCategoriesPage } from './hooks/useCategoriesPage';

export default function CategoriesPage() {
    const page = useCategoriesPage();

    const { editor, confirmation } = page;

    return (
        <Stack spacing={3} sx={{ maxWidth: 960, mx: 'auto' }}>
            <Stack
                direction={{ xs: 'column', sm: 'row' }}
                spacing={2}
                sx={{ justifyContent: 'space-between' }}
            >
                <Typography component="h1" variant="h1">
                    Категории
                </Typography>
                <Button variant="contained" onClick={() => page.setEditor({ category: null })}>
                    Создать категорию
                </Button>
            </Stack>

            {page.notice && (
                <Alert severity="success" closeText="Закрыть" onClose={() => page.setNotice('')}>
                    {page.notice}
                </Alert>
            )}

            <FormControlLabel
                label="Показывать архивные"
                control={
                    <Switch
                        checked={page.includeArchived}
                        onChange={(_, checked) => {
                            const next = new URLSearchParams(page.params);

                            if (checked) next.set('includeArchived', 'true');
                            else next.delete('includeArchived');

                            page.setParams(next);
                        }}
                    />
                }
            />
            {page.categories.isFetching && (
                <CircularProgress size={24} aria-label="Загрузка категорий" />
            )}

            {page.categories.isError && (
                <Alert
                    severity="error"
                    action={
                        <Button onClick={() => void page.categories.refetch()}>Повторить</Button>
                    }
                >
                    {apiErrorMessage(page.categories.error, 'Не удалось загрузить категории.')}
                </Alert>
            )}

            {page.categories.data && (
                <Card aria-busy={page.categories.isFetching}>
                    {page.categories.data.length ? (
                        <List aria-label="Категории операций">
                            {page.categories.data.map((category) => (
                                <ListItem
                                    key={category.id}
                                    sx={{ flexWrap: 'wrap', gap: 1, alignItems: 'center' }}
                                >
                                    <ListItemText
                                        primary={category.name}
                                        secondary={categoryTypeLabels[category.type]}
                                        sx={{ minWidth: 120, overflowWrap: 'anywhere' }}
                                    />
                                    <Stack
                                        direction="row"
                                        spacing={1}
                                        sx={{ alignItems: 'center', flexWrap: 'wrap' }}
                                    >
                                        {category.standard && (
                                            <Chip label="Стандартная" size="small" />
                                        )}
                                        {category.archivedAt && (
                                            <Chip label="В архиве" size="small" />
                                        )}
                                        {!category.standard && (
                                            <>
                                                <IconButton
                                                    aria-label={`Изменить категорию ${category.name}`}
                                                    onClick={() => page.setEditor({ category })}
                                                >
                                                    <EditOutlinedIcon />
                                                </IconButton>
                                                {!category.archivedAt && (
                                                    <IconButton
                                                        aria-label={`Архивировать категорию ${category.name}`}
                                                        onClick={() =>
                                                            page.ask({
                                                                category,
                                                                action: 'archive',
                                                            })
                                                        }
                                                    >
                                                        <ArchiveOutlinedIcon />
                                                    </IconButton>
                                                )}
                                                <IconButton
                                                    aria-label={`Удалить категорию ${category.name}`}
                                                    onClick={() =>
                                                        page.ask({ category, action: 'delete' })
                                                    }
                                                >
                                                    <DeleteOutlineIcon />
                                                </IconButton>
                                            </>
                                        )}
                                    </Stack>
                                </ListItem>
                            ))}
                        </List>
                    ) : (
                        <CardContent>Категорий пока нет. Создайте первую категорию.</CardContent>
                    )}
                </Card>
            )}

            {editor && (
                <CategoryDialog
                    category={editor.category}
                    onClose={() => page.setEditor(null)}
                    onSaved={() => {
                        page.setNotice(
                            editor.category ? 'Категория сохранена.' : 'Категория создана.',
                        );
                        page.setEditor(null);
                    }}
                />
            )}

            {confirmation && (
                <ConfirmActionDialog
                    title={
                        confirmation.action === 'archive'
                            ? 'Архивировать категорию?'
                            : 'Удалить категорию?'
                    }
                    description={
                        confirmation.action === 'archive'
                            ? `«${confirmation.category.name}» больше не будет доступна для новых операций и лимитов. История и существующие лимиты сохранятся.`
                            : `«${confirmation.category.name}» будет удалена. Удаление возможно, только если у категории нет операций и лимитов.`
                    }
                    label={confirmation.action === 'archive' ? 'Архивировать' : 'Удалить'}
                    destructive={confirmation.action === 'delete'}
                    busy={page.mutation.isPending}
                    error={
                        page.mutation.isError
                            ? apiErrorMessage(
                                  page.mutation.error,
                                  'Не удалось изменить категорию. Попробуйте снова.',
                              )
                            : undefined
                    }
                    onClose={() => page.setConfirmation(null)}
                    onConfirm={() => void page.confirmAction()}
                >
                    {confirmation.action === 'delete' &&
                        apiErrorStatus(page.removal.error) === 409 &&
                        !confirmation.category.archivedAt && (
                            <Button
                                sx={{ mt: 1 }}
                                onClick={() =>
                                    page.ask({ category: confirmation.category, action: 'archive' })
                                }
                            >
                                Архивировать вместо удаления
                            </Button>
                        )}
                </ConfirmActionDialog>
            )}
        </Stack>
    );
}
