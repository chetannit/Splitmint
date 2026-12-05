/**
 * Precision Currency & Debt Solver for SplitMint
 * Operates strictly in integer cents (Math.round(amount * 100)) to eliminate
 * IEEE 754 floating-point drift, with deterministic cent distribution.
 */

export const toCents = (value) => Math.round((Number(value) || 0) * 100);
export const fromCents = (cents) => Number(((cents || 0) / 100).toFixed(2));

/**
 * Normalizes splits deterministically into integer cents.
 * Strictly guarantees sum(splits) === totalAmount down to the exact cent.
 */
export const normalizeSplits = (expense) => {
  const totalCents = toCents(expense.amount);
  const splits = expense.splits || [];
  const count = splits.length;

  if (count === 0) return [];

  if (expense.splitMode === "equal") {
    const baseCents = Math.floor(totalCents / count);
    const remainder = totalCents - baseCents * count;
    return splits.map((split, idx) => {
      const shareCents = baseCents + (idx < remainder ? 1 : 0);
      return {
        participant: split.participant.toString(),
        amount: fromCents(shareCents),
        amountCents: shareCents,
      };
    });
  }

  if (expense.splitMode === "percentage") {
    const shares = splits.map((split, idx) => {
      const pct = Number(split.percentage) || 0;
      const rawCents = Math.floor((totalCents * pct) / 100);
      const fraction = (totalCents * pct) / 100 - rawCents;
      return {
        idx,
        participant: split.participant.toString(),
        pct,
        rawCents,
        fraction,
      };
    });

    const allocated = shares.reduce((sum, s) => sum + s.rawCents, 0);
    const diff = totalCents - allocated;

    // Distribute remainder cents to highest fractional remainder or highest percentage
    const sorted = [...shares].sort((a, b) => b.fraction - a.fraction || b.pct - a.pct);
    const extraCents = new Array(count).fill(0);
    for (let i = 0; i < diff && i < sorted.length; i++) {
      extraCents[sorted[i].idx] = 1;
    }

    return shares.map((s) => {
      const finalCents = s.rawCents + extraCents[s.idx];
      return {
        participant: s.participant,
        amount: fromCents(finalCents),
        amountCents: finalCents,
      };
    });
  }

  // Custom split mode
  const custom = splits.map((split) => {
    const cents = toCents(split.amount || 0);
    return {
      participant: split.participant.toString(),
      amount: fromCents(cents),
      amountCents: cents,
    };
  });

  const allocated = custom.reduce((sum, s) => sum + s.amountCents, 0);
  const diff = totalCents - allocated;
  if (diff !== 0 && custom.length > 0) {
    custom[custom.length - 1].amountCents += diff;
    custom[custom.length - 1].amount = fromCents(custom[custom.length - 1].amountCents);
  }

  return custom;
};

/**
 * Computes net balances for each participant in 2-decimal floats.
 * Net Balance = Total Paid - Total Share
 * Strictly preserves sum(balances) === 0.
 */
export const computeBalances = (expenses, participantIds = []) => {
  const balancesInCents = {};
  participantIds.forEach((id) => {
    balancesInCents[id.toString()] = 0;
  });

  expenses.forEach((expense) => {
    const payerId = expense.payer.toString();
    const expenseCents = toCents(expense.amount);
    const splits = normalizeSplits(expense);

    balancesInCents[payerId] = (balancesInCents[payerId] || 0) + expenseCents;

    splits.forEach((split) => {
      balancesInCents[split.participant] =
        (balancesInCents[split.participant] || 0) - split.amountCents;
    });
  });

  const balances = {};
  Object.entries(balancesInCents).forEach(([id, cents]) => {
    balances[id] = fromCents(cents);
  });

  return balances;
};

/**
 * Computes raw pairwise debt edges (before multi-party debt simplification).
 * Aggregates all direct obligations between pairs and offsets bilateral debts.
 */
export const computeRawDebts = (expenses, participantIds = []) => {
  const matrix = {};

  const ensureEntry = (id) => {
    const sId = id.toString();
    if (!matrix[sId]) matrix[sId] = {};
    return sId;
  };

  participantIds.forEach((id) => ensureEntry(id));

  expenses.forEach((expense) => {
    const payerId = ensureEntry(expense.payer);
    const splits = normalizeSplits(expense);
    splits.forEach((split) => {
      const splitId = ensureEntry(split.participant);
      if (splitId !== payerId) {
        matrix[splitId][payerId] = (matrix[splitId][payerId] || 0) + split.amountCents;
      }
    });
  });

  const participants = Object.keys(matrix);
  const rawDebts = [];

  for (let i = 0; i < participants.length; i++) {
    for (let j = i + 1; j < participants.length; j++) {
      const u = participants[i];
      const v = participants[j];
      const uOwesV = matrix[u]?.[v] || 0;
      const vOwesU = matrix[v]?.[u] || 0;
      const net = uOwesV - vOwesU;

      if (net > 0) {
        rawDebts.push({
          from: u,
          to: v,
          amount: fromCents(net),
        });
      } else if (net < 0) {
        rawDebts.push({
          from: v,
          to: u,
          amount: fromCents(-net),
        });
      }
    }
  }

  return rawDebts;
};

/**
 * Binary Max-Heap implementation for O(N log N) priority debt settlement.
 */
class MaxHeap {
  constructor() {
    this.heap = [];
  }

  get size() {
    return this.heap.length;
  }

  push(item) {
    this.heap.push(item);
    this._bubbleUp(this.heap.length - 1);
  }

  pop() {
    if (this.heap.length === 0) return null;
    const top = this.heap[0];
    const bottom = this.heap.pop();
    if (this.heap.length > 0) {
      this.heap[0] = bottom;
      this._bubbleDown(0);
    }
    return top;
  }

  _bubbleUp(index) {
    while (index > 0) {
      const parent = (index - 1) >> 1;
      if (this.heap[index].amount > this.heap[parent].amount) {
        [this.heap[index], this.heap[parent]] = [this.heap[parent], this.heap[index]];
        index = parent;
      } else {
        break;
      }
    }
  }

  _bubbleDown(index) {
    const len = this.heap.length;
    while (true) {
      let largest = index;
      const left = 2 * index + 1;
      const right = 2 * index + 2;

      if (left < len && this.heap[left].amount > this.heap[largest].amount) {
        largest = left;
      }
      if (right < len && this.heap[right].amount > this.heap[largest].amount) {
        largest = right;
      }
      if (largest !== index) {
        [this.heap[index], this.heap[largest]] = [this.heap[largest], this.heap[index]];
        index = largest;
      } else {
        break;
      }
    }
  }
}

/**
 * Solves minimum cash-flow debt settlement using greedy Max-Heaps.
 * Returns the minimal sequence of transactions to settle all debts.
 */
export const suggestSettlements = (balances) => {
  const creditorsHeap = new MaxHeap();
  const debtorsHeap = new MaxHeap();

  Object.entries(balances).forEach(([participantId, amount]) => {
    const cents = toCents(amount);
    if (cents > 0) {
      creditorsHeap.push({ participantId, amount: cents });
    } else if (cents < 0) {
      debtorsHeap.push({ participantId, amount: -cents });
    }
  });

  const settlements = [];

  while (debtorsHeap.size > 0 && creditorsHeap.size > 0) {
    const debtor = debtorsHeap.pop();
    const creditor = creditorsHeap.pop();

    const settleCents = Math.min(debtor.amount, creditor.amount);

    if (settleCents > 0) {
      settlements.push({
        from: debtor.participantId,
        to: creditor.participantId,
        amount: fromCents(settleCents),
      });

      debtor.amount -= settleCents;
      creditor.amount -= settleCents;
    }

    if (debtor.amount > 0) debtorsHeap.push(debtor);
    if (creditor.amount > 0) creditorsHeap.push(creditor);
  }

  return settlements;
};
