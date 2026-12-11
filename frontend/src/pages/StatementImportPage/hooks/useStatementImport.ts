import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router';

import { useGetCategoriesQuery } from '../../../hooks/api/categories';
import {
    useConfirmStatement,
    useRestoreStatement,
    useUploadStatement,
} from '../../../hooks/api/statements';
import type { StatementPreview } from '../../../types/statements';
import { apiErrorDetail, apiErrorMessage, apiErrorStatus } from '../../../utils/apiError';
import { amountSchema, amountToNumber } from '../../../utils/format';
import { confirmedRow, draftFromRow, validateRow, type RowDraft } from './validation';

export function useStatementImport() {
    const categories = useGetCategoriesQuery();
    const upload = useUploadStatement();
    const confirmation = useConfirmStatement();
    const restore = useRestoreStatement();

    const [params, setParams] = useSearchParams();

    const [preview, setPreview] = useState<StatementPreview | null>(null);
    const [rows, setRows] = useState<RowDraft[]>([]);
    const [error, setError] = useState('');
    const [review, setReview] = useState(false);
    const pending = useRef(false);
    const active = useRef(true);

    useEffect(() => {
        active.current = true;

        return () => {
            active.current = false;
        };
    }, []);

    const busy = upload.isPending || confirmation.isPending || restore.isPending;

    function show(result: StatementPreview) {
        if (!active.current) return;

        setPreview(result);
        setRows(result.rows.map(draftFromRow));
        setParams({ batch: result.batchId });
        setReview(false);
    }

    async function loadPrevious() {
        const id = params.get('batch');

        if (!id || pending.current) return;

        pending.current = true;
        setError('');

        try {
            show(await restore.mutateAsync(id));
        } catch (e) {
            setError(
                apiErrorMessage(e, 'Не удалось восстановить предпросмотр. Загрузите файл снова.'),
            );
        } finally {
            pending.current = false;
        }
    }

    async function load(file: File | undefined) {
        if (!file || pending.current || busy) return;

        if (
            !file.name.toLowerCase().endsWith('.pdf') ||
            file.size === 0 ||
            file.size > 10 * 1024 * 1024
        ) {
            setError('Выберите непустой PDF размером до 10 МБ.');

            return;
        }

        pending.current = true;
        setError('');

        try {
            show(await upload.mutateAsync(file));
        } catch (e) {
            const detail = apiErrorDetail(e);
            const invalidFile = detail.includes('totals do not match')
                ? 'Суммы распознанных операций не совпали с итогами выписки. Импорт остановлен. Скачайте исходный PDF из Сбербанк Онлайн повторно.'
                : 'Не удалось прочитать PDF полностью. Используйте текстовую выписку по платёжному счёту или справку по операции из Сбербанк Онлайн, без пароля.';

            setError(
                apiErrorMessage(e, 'Не удалось разобрать PDF.', {
                    400: invalidFile,
                    413: 'Размер файла превышает 10 МБ.',
                }),
            );
        } finally {
            pending.current = false;
        }
    }

    function update(id: number, patch: Partial<RowDraft>) {
        setRows((current) => current.map((row) => (row.id === id ? { ...row, ...patch } : row)));
        setError('');
    }

    const visiblePreview = preview?.batchId === params.get('batch') ? preview : null;
    const selected = rows.filter((r) => r.selected);
    const invalid = selected.some((row) => validateRow(row, categories.data ?? []).length > 0);

    const totals = { income: 0, expenses: 0 };

    for (const row of selected) {
        const parsed = amountSchema.safeParse(row.amount);

        if (!parsed.success) continue;

        const kopecks = Math.round(amountToNumber(parsed.data) * 100);

        if (row.type === 'INCOME') totals.income += kopecks;
        if (row.type === 'EXPENSE') totals.expenses += kopecks;
    }

    const income = totals.income / 100;
    const expenses = totals.expenses / 100;

    function beginConfirm() {
        if (!selected.length) {
            setError('Выберите хотя бы одну операцию.');

            return;
        }

        if (invalid) {
            setError('Исправьте выбранные строки или исключите их из импорта.');

            return;
        }

        setReview(true);
    }

    async function confirm() {
        if (!visiblePreview || pending.current || busy || invalid || !selected.length) return;

        pending.current = true;
        setError('');

        try {
            show(
                await confirmation.mutateAsync({
                    batchId: visiblePreview.batchId,
                    rows: selected.map(confirmedRow),
                }),
            );
        } catch (e) {
            setReview(false);
            setError(
                apiErrorMessage(e, 'Не удалось сохранить импорт. Можно повторить запрос.', {
                    409: 'Обнаружено совпадение с историей. Проверьте строки и подтвердите возможные дубли.',
                }),
            );

            if (apiErrorStatus(e) === 409)
                setRows((current) =>
                    current.map((row) =>
                        row.selected ? { ...row, possibleDuplicate: true } : row,
                    ),
                );
        } finally {
            pending.current = false;
        }
    }

    function cancel() {
        if (busy) return;

        setPreview(null);
        setRows([]);
        setParams({});
        setError('');
    }

    return {
        categories,
        preview: visiblePreview,
        income,
        expenses,
        rows,
        error,
        busy,
        review,
        setReview,
        selected,
        invalid,
        update,
        load,
        loadPrevious,
        beginConfirm,
        confirm,
        cancel,
        previousBatch: params.get('batch'),
    };
}
