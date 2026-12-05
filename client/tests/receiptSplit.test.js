import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { computeItemizedCustomSplits } from "../src/utils/receiptSplit.js";

describe("Itemized Receipt Custom Splitter", () => {
  const participants = [{ _id: "p1" }, { _id: "p2" }, { _id: "p3" }];

  it("allocates item shares plus proportional tax and tip to the exact cent", () => {
    const { customSplits, unassignedCount, itemsSubtotal, extraCharges } =
      computeItemizedCustomSplits({
        participants,
        total: 36,
        items: [
          { name: "Pizza", price: 20 },
          { name: "Pasta", price: 10 },
        ],
        assignments: {
          0: ["p1", "p2"],
          1: ["p2"],
        },
      });

    assert.equal(unassignedCount, 0);
    assert.equal(itemsSubtotal, 30);
    assert.equal(extraCharges, 6);
    assert.equal(customSplits.p1, "12.00");
    assert.equal(customSplits.p2, "24.00");
    assert.equal(customSplits.p3, "0.00");
  });

  it("reconciles rounding remainders so sum strictly matches total", () => {
    const { customSplits } = computeItemizedCustomSplits({
      participants,
      total: 10,
      items: [{ name: "Shared Platter", price: 10 }],
      assignments: {
        0: ["p1", "p2", "p3"],
      },
    });

    const sumCents = Object.values(customSplits).reduce(
      (sum, val) => sum + Math.round(Number(val) * 100),
      0
    );
    assert.equal(sumCents, 1000);
    assert.equal(customSplits.p1, "3.34");
    assert.equal(customSplits.p2, "3.33");
    assert.equal(customSplits.p3, "3.33");
  });

  it("splits unassigned items evenly and tracks unassignedCount", () => {
    const { customSplits, unassignedCount } = computeItemizedCustomSplits({
      participants,
      total: 30,
      items: [
        { name: "Coffee", price: 15 },
        { name: "Muffin", price: 15 },
      ],
      assignments: {
        0: ["p1"],
        1: [],
      },
    });

    assert.equal(unassignedCount, 1);
    assert.equal(customSplits.p1, "20.00");
    assert.equal(customSplits.p2, "5.00");
    assert.equal(customSplits.p3, "5.00");
  });
});
