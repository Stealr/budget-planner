import { confirmStatement, getStatement, uploadStatement } from '../../services/api/statements';
import { useResourceMutation } from './useResourceMutation';

export function useUploadStatement() {
    return useResourceMutation(uploadStatement, []);
}

export function useConfirmStatement() {
    return useResourceMutation(confirmStatement, ['Transactions', 'Dashboard', 'Limits']);
}

export function useRestoreStatement() {
    return useResourceMutation(getStatement, []);
}
