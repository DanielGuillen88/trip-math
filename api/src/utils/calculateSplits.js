import {
  EXPENSE_TYPES,
  SPLIT_TYPES,
  ERROR_MESSAGES,
} from '@trip-math/com';

export const buildValidatedSplits = ({
  amount,
  expenseType = 'shared',
  splitType = 'equal',
  splits = [],
  participants = [],
  tripMembers = [],
}) => {
  if (!EXPENSE_TYPES.includes(expenseType)) {
    const err = new Error(ERROR_MESSAGES.EXPENSE.INVALID_EXPENSE_TYPE);
    err.statusCode = 400;
    throw err;
  }

  const memberIds = tripMembers.map((m) => m.user.toString());

  // 1. Gasto personal: sin reparto
  if (expenseType === 'personal') {
    return {
      finalSplitType: 'none',
      finalSplits: [],
    };
  }

  // 2. Gasto compartido: validar splitType
  if (!['equal', 'exact'].includes(splitType)) {
    const err = new Error(ERROR_MESSAGES.EXPENSE.INVALID_SPLIT_TYPE);
    err.statusCode = 400;
    throw err;
  }

  // 3. Reparto equitativo ('equal')
  if (splitType === 'equal') {
    const targetIds = participants.length > 0 ? participants.map(String) : memberIds;

    if (targetIds.length === 0 || !targetIds.every((id) => memberIds.includes(id))) {
      const err = new Error(ERROR_MESSAGES.EXPENSE.INVALID_PARTICIPANTS);
      err.statusCode = 400;
      throw err;
    }

    // Cálculo exacto en céntimos para evitar pérdidas de 0.01 €
    const totalCents = Math.round(amount * 100);
    const baseCents = Math.floor(totalCents / targetIds.length);
    let remainderCents = totalCents - baseCents * targetIds.length;

    const finalSplits = targetIds.map((userId) => {
      const extraCent = remainderCents > 0 ? 1 : 0;
      if (remainderCents > 0) remainderCents -= 1;
      return {
        user: userId,
        amount: (baseCents + extraCent) / 100,
      };
    });

    return { finalSplitType: 'equal', finalSplits };
  }

  // 4. Reparto por importes exactos ('exact')
  if (!Array.isArray(splits) || splits.length === 0) {
    const err = new Error(ERROR_MESSAGES.EXPENSE.SPLIT_MISMATCH);
    err.statusCode = 400;
    throw err;
  }

  let sumCents = 0;
  const finalSplits = splits.map((item) => {
    const userId = item.user?.toString();
    if (!userId || !memberIds.includes(userId)) {
      const err = new Error(ERROR_MESSAGES.EXPENSE.INVALID_PARTICIPANTS);
      err.statusCode = 400;
      throw err;
    }
    if (typeof item.amount !== 'number' || Number.isNaN(item.amount) || item.amount < 0) {
      const err = new Error(ERROR_MESSAGES.EXPENSE.INVALID_AMOUNT);
      err.statusCode = 400;
      throw err;
    }
    sumCents += Math.round(item.amount * 100);
    return { user: userId, amount: Math.round(item.amount * 100) / 100 };
  });

  if (Math.abs(sumCents - Math.round(amount * 100)) > 1) {
    const err = new Error(ERROR_MESSAGES.EXPENSE.SPLIT_MISMATCH);
    err.statusCode = 400;
    throw err;
  }

  return { finalSplitType: 'exact', finalSplits };
};