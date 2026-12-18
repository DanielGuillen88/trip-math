import { getTodayLocal, toDateInput, ERROR_MESSAGES } from '@trip-math/com';

// Construye el formulario inicial para agregar o editar un gasto
export const buildInitialForm = (members, currentUserId, expenseToEdit = null) => {
    const memberIds = members.map((m) => (m.user || m)._id);
    const initialExact = {};
    memberIds.forEach((id) => {
        initialExact[id] = '';
    });

    if (expenseToEdit) {
        const existingSplits = expenseToEdit.splits || [];
        existingSplits.forEach((s) => {
            const uid = s.user?._id || s.user;
            if (uid) {
                initialExact[uid] = String(s.amount ?? '');
            }
        });

        const splitUserIds = existingSplits
        .map((s) => s.user?._id || s.user)
        .filter(Boolean);

        return {
            title: expenseToEdit.title || '',
            amount: String(expenseToEdit.amount ?? ''),
            category: expenseToEdit.category || 'Otros',
            date: expenseToEdit.date ? toDateInput(expenseToEdit.date) : getTodayLocal(),
            expenseType: expenseToEdit.expenseType || 'personal',
            paidBy:
                expenseToEdit.paidBy?._id ||
                expenseToEdit.paidBy ||
                currentUserId ||
                memberIds[0] ||
                '',
            splitType: expenseToEdit.splitType || 'equal',
            selectedMembers: splitUserIds.length > 0 ? splitUserIds : memberIds,
            exactAmounts: initialExact,
            notes: expenseToEdit.notes || '',
        };
    }

    return {
        title: '',
        amount: '',
        category: 'Otros',
        date: getTodayLocal(),
        expenseType: 'personal',
        paidBy: currentUserId || memberIds[0] || '',
        splitType: 'equal',
        selectedMembers: memberIds,
        exactAmounts: initialExact,
        notes: '',
    };
};

// Comprueba si hay cambios en el formulario de gasto al editarlo
export const hasExpenseChanges = (formData, initialData) => {
  return (
        formData.title !== initialData.title ||
        String(formData.amount) !== String(initialData.amount) ||
        formData.category !== initialData.category ||
        formData.date !== initialData.date ||
        formData.expenseType !== initialData.expenseType ||
        formData.paidBy !== initialData.paidBy ||
        formData.splitType !== initialData.splitType ||
        formData.notes !== initialData.notes ||
        JSON.stringify(formData.selectedMembers) !==
        JSON.stringify(initialData.selectedMembers) ||
        JSON.stringify(formData.exactAmounts) !==
        JSON.stringify(initialData.exactAmounts)
  );
};

// Valida los campos del formulario de gasto
export const buildExpensePayload = ({
        formData,
        tripId,
        userId,
        normalizedMembers,
        currency,
    }) => {
    const totalAmount = Number(formData.amount) || 0;

    if (!formData.title.trim()) {
        return { error: ERROR_MESSAGES.EXPENSE.INVALID_TITLE };
    }

    if (Number.isNaN(totalAmount) || totalAmount <= 0) {
        return { error: ERROR_MESSAGES.EXPENSE.INVALID_AMOUNT };
    }

    const payload = {
        tripId,
        title: formData.title.trim(),
        amount: Number(totalAmount.toFixed(2)),
        category: formData.category,
        expenseType: formData.expenseType,
        date: formData.date || getTodayLocal(),
        notes: formData.notes.trim(),
    };

    if (formData.expenseType === 'personal') {
        payload.paidBy = userId;
        payload.splitType = 'exact';
        payload.splits = [{ user: userId, amount: payload.amount }];
        return { payload };
    }

    payload.paidBy = formData.paidBy;
    payload.splitType = formData.splitType;

    if (formData.splitType === 'equal') {
        if (formData.selectedMembers.length === 0) {
            return {
                error: 'Selecciona al menos un participante para dividir el gasto.',
            };
        }
        payload.participants = formData.selectedMembers;
        return { payload };
    }

    const exactSum = normalizedMembers.reduce(
        (sum, m) => sum + (Number(formData.exactAmounts[m._id]) || 0),
        0
    );
    const exactDiff = Number((totalAmount - exactSum).toFixed(2));

    const splits = normalizedMembers
        .map((m) => ({
            user: m._id,
            amount: Number((Number(formData.exactAmounts[m._id]) || 0).toFixed(2)),
        }))
        .filter((s) => s.amount > 0);

    if (splits.length === 0) {
        return { error: 'Indica al menos un importe mayor que 0.' };
    }

    if (Math.abs(exactDiff) > 0.01) {
        return {
            error: `La suma de los importes (${exactSum.toFixed(2)} ${currency}) no coincide con el total (${totalAmount.toFixed(2)} ${currency}).`,
        };
    }

    payload.splits = splits;
    return { payload };
};