const roundTo2 = (value) => Math.round((value + Number.EPSILON) * 100) / 100;

const normalizeSplits = (expense) => {
  const total = expense.amount;
  if (expense.splitMode === "equal") {
    const count = expense.splits.length;
    const base = roundTo2(total / count);
    const amounts = expense.splits.map(() => base);
    const diff = roundTo2(total - amounts.reduce((sum, val) => sum + val, 0));
    if (diff !== 0 && amounts.length > 0) {
      amounts[amounts.length - 1] = roundTo2(
        amounts[amounts.length - 1] + diff,
      );
    }
    return expense.splits.map((split, idx) => ({
      participant: split.participant.toString(),
      amount: amounts[idx],
    }));
  }

  if (expense.splitMode === "percentage") {
    const normalized = expense.splits.map((split) => ({
      participant: split.participant.toString(),
      amount: roundTo2((total * split.percentage) / 100),
    }));
    const diff = roundTo2(
      total - normalized.reduce((sum, val) => sum + val.amount, 0),
    );
    if (diff !== 0 && normalized.length > 0) {
      normalized[normalized.length - 1].amount = roundTo2(
        normalized[normalized.length - 1].amount + diff,
      );
    }
    return normalized;
  }

  const custom = expense.splits.map((split) => ({
    participant: split.participant.toString(),
    amount: roundTo2(split.amount || 0),
  }));
  const diff = roundTo2(
    total - custom.reduce((sum, val) => sum + val.amount, 0),
  );
  if (diff !== 0 && custom.length > 0) {
    custom[custom.length - 1].amount = roundTo2(
      custom[custom.length - 1].amount + diff,
    );
  }
  return custom;
};

export const computeBalances = (expenses, participantIds) => {
  const balances = {};
  participantIds.forEach((id) => {
    balances[id.toString()] = 0;
  });

  expenses.forEach((expense) => {
    const payerId = expense.payer.toString();
    const splits = normalizeSplits(expense);
    balances[payerId] = roundTo2((balances[payerId] || 0) + expense.amount);
    splits.forEach((split) => {
      balances[split.participant] = roundTo2(
        (balances[split.participant] || 0) - split.amount,
      );
    });
  });

  return balances;
};

export const suggestSettlements = (balances) => {
  const creditors = [];
  const debtors = [];

  Object.entries(balances).forEach(([participantId, amount]) => {
    if (amount > 0) {
      creditors.push({ participantId, amount: roundTo2(amount) });
    } else if (amount < 0) {
      debtors.push({ participantId, amount: roundTo2(-amount) });
    }
  });

  const settlements = [];
  let i = 0;
  let j = 0;

  while (i < debtors.length && j < creditors.length) {
    const debtor = debtors[i];
    const creditor = creditors[j];
    const pay = roundTo2(Math.min(debtor.amount, creditor.amount));

    if (pay > 0) {
      settlements.push({
        from: debtor.participantId,
        to: creditor.participantId,
        amount: pay,
      });
      debtor.amount = roundTo2(debtor.amount - pay);
      creditor.amount = roundTo2(creditor.amount - pay);
    }

    if (debtor.amount === 0) i += 1;
    if (creditor.amount === 0) j += 1;
  }

  return settlements;
};
