import type { ConfirmedRow, StatementPreview } from '../../types/statements';
import { apiClient } from '../apiClient';

export async function uploadStatement(file: File) {
    const body = new FormData();
    body.append('file', file);
    const { data } = await apiClient.post<StatementPreview>('v1/statements', body);

    return data;
}

export async function getStatement(batchId: string, signal?: AbortSignal) {
    const { data } = await apiClient.get<StatementPreview>(`v1/statements/${batchId}`, { signal });

    return data;
}

export async function confirmStatement({
    batchId,
    rows,
}: {
    batchId: string;
    rows: ConfirmedRow[];
}) {
    const { data } = await apiClient.post<StatementPreview>(`v1/statements/${batchId}/confirm`, {
        rows,
    });

    return data;
}
