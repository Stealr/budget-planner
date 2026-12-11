export type CategoryType = 'INCOME' | 'EXPENSE';
export type CategoryInput = { name: string; type: CategoryType };
export type Category = CategoryInput & {
    id: number;
    createdAt: string;
    standard: boolean;
    archivedAt: string | null;
};
