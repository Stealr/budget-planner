import { apiClient } from '../apiClient';

export async function deleteAccount(password: string) {
    const { data } = await apiClient.delete<void>('v1/account', {
        data: { confirmed: true, password },
        keepSessionOnInvalidPassword: true,
    });

    return data;
}
