export type GoalInput = { name: string; targetAmount: number; dueDate: string };
export type Goal = GoalInput & {
    id: number;
    savedAmount: number;
    progressPercent: number;
    completed: boolean;
};
export type Contribution = { goalId: number; requestId: string; amount: number };
