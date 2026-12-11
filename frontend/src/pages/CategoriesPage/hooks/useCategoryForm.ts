import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import {
    useCreateCategoryMutation,
    useUpdateCategoryMutation,
} from '../../../hooks/api/categories';
import { type Category } from '../../../types/categories';

const schema = z.object({
    name: z.string().trim().min(1, 'Введите название').max(100, 'Максимум 100 символов'),
    type: z.enum(['INCOME', 'EXPENSE']),
});

type Fields = z.input<typeof schema>;

export function useCategoryForm({
    category,
    onSaved,
}: {
    category: Category | null;
    onSaved: () => void;
}) {
    const creation = useCreateCategoryMutation();
    const updating = useUpdateCategoryMutation();

    const mutation = category ? updating : creation;

    const {
        register,
        control,
        handleSubmit,
        formState: { errors, isSubmitting },
    } = useForm<Fields>({
        resolver: zodResolver(schema),
        defaultValues: { name: category?.name ?? '', type: category?.type ?? 'EXPENSE' },
    });

    const busy = isSubmitting || mutation.isPending;

    async function submit(body: Fields) {
        try {
            if (category) await updating.mutateAsync({ id: category.id, body });
            else await creation.mutateAsync(body);

            onSaved();
        } catch {
            return;
        }
    }

    return { mutation, register, control, handleSubmit, errors, busy, submit };
}
