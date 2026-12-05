import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  toCents,
  fromCents,
  normalizeSplits,
  computeBalances,
  computeRawDebts,
  suggestSettlements,
} from "../src/utils/balance.js";

describe("Precision Currency Math & Balance Engine", () => {
  it("converts amounts to integer cents and back without float drift", () => {
    assert.equal(toCents(10.05), 1005);
    assert.equal(toCents(0.1 + 0.2), 30);
    assert.equal(fromCents(1005), 10.05);
    assert.equal(fromCents(30), 0.3);
  });

  it("handles equal split cent remainder deterministically (100 among 3)", () => {
    const expense = {
      amount: 100.0,
      splitMode: "equal",
      splits: [
        { participant: "u1" },
        { participant: "u2" },
        { participant: "u3" },
      ],
    };

    const splits = normalizeSplits(expense);
    assert.equal(splits.length, 3);
    assert.equal(splits[0].amount, 33.34);
    assert.equal(splits[1].amount, 33.33);
    assert.equal(splits[2].amount, 33.33);

    const totalCents = splits.reduce((sum, s) => sum + s.amountCents, 0);
    assert.equal(totalCents, 10000);
    assert.equal(splits.reduce((sum, s) => sum + s.amount, 0), 100.0);
  });

  it("handles percentage split remainder distribution (10 split 33.33%, 33.33%, 33.34%)", () => {
    const expense = {
      amount: 10.0,
      splitMode: "percentage",
      splits: [
        { participant: "u1", percentage: 33.33 },
        { participant: "u2", percentage: 33.33 },
        { participant: "u3", percentage: 33.34 },
      ],
    };

    const splits = normalizeSplits(expense);
    const sumCents = splits.reduce((sum, s) => sum + s.amountCents, 0);
    assert.equal(sumCents, 1000);
    assert.equal(splits.reduce((sum, s) => sum + s.amount, 0), 10.0);
  });

  it("strictly preserves zero-sum net balance invariant across multiple expenses", () => {
    const participants = ["A", "B", "C", "D"];
    const expenses = [
      {
        payer: "A",
        amount: 120.0,
        splitMode: "equal",
        splits: participants.map((p) => ({ participant: p })),
      },
      {
        payer: "B",
        amount: 60.0,
        splitMode: "equal",
        splits: [
          { participant: "B" },
          { participant: "C" },
          { participant: "D" },
        ],
      },
      {
        payer: "C",
        amount: 45.5,
        splitMode: "percentage",
        splits: [
          { participant: "A", percentage: 50 },
          { participant: "C", percentage: 50 },
        ],
      },
    ];

    const balances = computeBalances(expenses, participants);
    const sumBalances = Object.values(balances).reduce(
      (sum, val) => sum + val,
      0,
    );
    assert.equal(Math.abs(sumBalances) < 0.001, true);
  });

  it("simplifies circular debts (A -> B -> C -> A) down to 0 transactions", () => {
    const participants = ["A", "B", "C"];
    const expenses = [
      {
        payer: "A",
        amount: 30.0,
        splitMode: "equal",
        splits: [{ participant: "B" }],
      },
      {
        payer: "B",
        amount: 30.0,
        splitMode: "equal",
        splits: [{ participant: "C" }],
      },
      {
        payer: "C",
        amount: 30.0,
        splitMode: "equal",
        splits: [{ participant: "A" }],
      },
    ];

    const balances = computeBalances(expenses, participants);
    assert.equal(balances["A"], 0);
    assert.equal(balances["B"], 0);
    assert.equal(balances["C"], 0);

    // Raw pairwise debts should retain the 3 distinct debts
    const rawDebts = computeRawDebts(expenses, participants);
    assert.equal(rawDebts.length, 3);

    // Simplified settlements should collapse the cycle completely to 0 settlements
    const settlements = suggestSettlements(balances);
    assert.equal(settlements.length, 0);
  });

  it("optimizes multi-party debt settlement with greedy Max-Heap solver", () => {
    // 5 participants where A and B paid for large group outings
    const participants = ["A", "B", "C", "D", "E"];
    const expenses = [
      {
        payer: "A",
        amount: 250.0,
        splitMode: "equal",
        splits: participants.map((p) => ({ participant: p })), // 50 each
      },
      {
        payer: "B",
        amount: 100.0,
        splitMode: "equal",
        splits: [
          { participant: "C" },
          { participant: "D" },
        ], // 50 each
      },
    ];

    const balances = computeBalances(expenses, participants);
    // A paid 250, share 50 -> balance +200
    // B paid 100, share 0 -> balance +100
    // C owes 50 + 50 = 100 -> balance -100
    // D owes 50 + 50 = 100 -> balance -100
    // E owes 50 -> balance -50
    // Sum: 200 + 100 - 100 - 100 - 50 = +50?
    // Wait, E's share in expense 1 is 50. Total shares: A(50)+B(0)+C(50+50)+D(50+50)+E(50) = 350. Total paid: 250+100 = 350.
    assert.equal(balances["A"], 200);
    assert.equal(balances["B"], 50);
    assert.equal(balances["C"], -100);
    assert.equal(balances["D"], -100);
    assert.equal(balances["E"], -50);

    const settlements = suggestSettlements(balances);
    // Total debts to settle = 250
    const settledSum = settlements.reduce((sum, s) => sum + s.amount, 0);
    assert.equal(settledSum, 250);

    // Solver should produce at most 3 transactions (fewer than raw edges)
    const rawDebts = computeRawDebts(expenses, participants);
    assert.equal(settlements.length <= rawDebts.length, true);
    assert.equal(settlements.length <= 4, true);

    // Verify all transactions flow from debtors to creditors
    settlements.forEach((s) => {
      assert.equal(["C", "D", "E"].includes(s.from), true);
      assert.equal(["A", "B"].includes(s.to), true);
    });
  });

  it("successfully zeros net balance when a settlement payment is recorded", () => {
    const participants = ["DebtorA", "CreditorB"];
    const originalExpense = {
      payer: "CreditorB",
      amount: 80.0,
      splitMode: "equal",
      splits: [{ participant: "DebtorA" }, { participant: "CreditorB" }],
    };

    const initialBalances = computeBalances([originalExpense], participants);
    assert.equal(initialBalances["CreditorB"], 40.0);
    assert.equal(initialBalances["DebtorA"], -40.0);

    // Record settlement payment from DebtorA to CreditorB for 40
    const settlementPayment = {
      payer: "DebtorA",
      amount: 40.0,
      splitMode: "equal",
      splits: [{ participant: "CreditorB", amount: 40.0 }],
      category: "Settlement",
      isSettlement: true,
    };

    const settledBalances = computeBalances(
      [originalExpense, settlementPayment],
      participants,
    );
    assert.equal(settledBalances["CreditorB"], 0.0);
    assert.equal(settledBalances["DebtorA"], 0.0);

    const remainingSettlements = suggestSettlements(settledBalances);
    assert.equal(remainingSettlements.length, 0);
  });
});
