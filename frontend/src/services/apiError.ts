export class ApiError extends Error {
    constructor(
        public status: number | 'FETCH_ERROR' | 'TIMEOUT_ERROR' | 'CUSTOM_ERROR',
        public data?: unknown,
    ) {
        super('API request failed');
    }
}
