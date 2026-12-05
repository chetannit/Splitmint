import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { normalizeReceiptData } from "../src/controllers/aiController.js";

describe("Receipt Normalization", () => {
  it("normalizes valid Gemini receipt output and keeps positive items", () => {
    const receipt = normalizeReceiptData({
      merchant: "  Olive Bistro  ",
      date: "2026-11-20",
      category: "Food & Drink",
      subtotal: 42.5,
      tax: 3.4,
      tip: 6.1,
      total: 52.0,
      items: [
        { name: "Margherita Pizza", quantity: 1, price: 18.5 },
        { name: "Truffle Pasta", quantity: 1, price: 24.0 },
        { name: "Discount", quantity: 1, price: -2.0 },
      ],
    });

    assert.equal(receipt.merchant, "Olive Bistro");
    assert.equal(receipt.date, "2026-11-20");
    assert.equal(receipt.category, "Food & Drink");
    assert.equal(receipt.total, 52.0);
    assert.equal(receipt.items.length, 2);
  });

  it("falls back to safe defaults when category, date, or total are missing", () => {
    const receipt = normalizeReceiptData({
      merchant: "",
      date: "invalid-date",
      category: "Settlement",
      tax: 2.0,
      tip: 3.0,
      items: [{ name: "Latte", quantity: 2, price: 10.0 }],
    });

    assert.equal(receipt.merchant, "Scanned Receipt");
    assert.match(receipt.date, /^\d{4}-\d{2}-\d{2}$/);
    assert.equal(receipt.category, "Other");
    assert.equal(receipt.subtotal, 10.0);
    assert.equal(receipt.total, 15.0);
  });
});
