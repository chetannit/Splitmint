import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { parseSmartText } from "../src/utils/parser.js";

describe("Smart Natural Language Shorthand Parser", () => {
  const participants = [
    { _id: "p1", name: "Alex Morgan", isPrimary: true },
    { _id: "p2", name: "Rahul Verma" },
    { _id: "p3", name: "Sneha Patel" },
  ];

  it("parses dinner shorthand with amount, payer, and category", () => {
    const input = "Dinner at Olive 2450 paid by Rahul split equally";
    const res = parseSmartText(input, participants);

    assert.equal(res.amount, "2450");
    assert.equal(res.payerId, "p2");
    assert.equal(res.category, "Food & Drink");
    assert.equal(res.splitMode, "equal");
    assert.match(res.description, /Dinner at Olive/i);
  });

  it("parses flight ticket with percentage split", () => {
    const input = "Flight tickets 18000 paid by Sneha split percentage";
    const res = parseSmartText(input, participants);

    assert.equal(res.amount, "18000");
    assert.equal(res.payerId, "p3");
    assert.equal(res.category, "Travel");
    assert.equal(res.splitMode, "percentage");
    assert.match(res.description, /Flight tickets/i);
  });

  it("defaults payer to primary participant when payer is unspecified", () => {
    const input = "Costco Pantry Groceries 120.50";
    const res = parseSmartText(input, participants);

    assert.equal(res.amount, "120.50");
    assert.equal(res.payerId, "p1");
    assert.equal(res.category, "Shopping");
    assert.equal(res.splitMode, "equal");
  });
});
