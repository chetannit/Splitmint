import { toCents } from "../utils/balance.js";

/**
 * Validates expense creation and update payloads
 */
export const validateExpensePayload = (req, res, next) => {
  const { amount, splitMode, splits, description, payerId, date } = req.body;

  if (req.method === "POST") {
    if (!description || typeof description !== "string" || !description.trim()) {
      return res.status(400).json({ error: "Description is required" });
    }
    if (!payerId) {
      return res.status(400).json({ error: "Payer is required" });
    }
    if (!date) {
      return res.status(400).json({ error: "Date is required" });
    }
    if (amount === undefined || amount === null) {
      return res.status(400).json({ error: "Amount is required" });
    }
    if (!splitMode) {
      return res.status(400).json({ error: "Split mode is required" });
    }
  }

  if (amount !== undefined) {
    const numAmount = Number(amount);
    if (isNaN(numAmount) || numAmount <= 0) {
      return res.status(400).json({ error: "Amount must be a positive number" });
    }
  }

  if (splitMode !== undefined) {
    if (!["equal", "custom", "percentage"].includes(splitMode)) {
      return res.status(400).json({
        error: "splitMode must be 'equal', 'custom', or 'percentage'",
      });
    }
  }

  if (splits !== undefined) {
    if (!Array.isArray(splits) || splits.length === 0) {
      return res.status(400).json({ error: "At least one participant split is required" });
    }

    for (const split of splits) {
      if (!split.participant) {
        return res.status(400).json({ error: "Each split must specify a participant" });
      }
    }

    const mode = splitMode || req.body.splitMode;
    const expenseAmount = amount !== undefined ? Number(amount) : undefined;

    if (mode === "percentage") {
      let totalPct = 0;
      for (const split of splits) {
        const pct = Number(split.percentage);
        if (isNaN(pct) || pct < 0) {
          return res.status(400).json({ error: "Split percentages must be non-negative" });
        }
        totalPct += pct;
      }
      if (Math.abs(totalPct - 100) > 0.01) {
        return res.status(400).json({ error: "Percentage split must sum to 100%" });
      }
    }

    if (mode === "custom" && expenseAmount !== undefined) {
      let totalCustomCents = 0;
      for (const split of splits) {
        const splitAmt = Number(split.amount);
        if (isNaN(splitAmt) || splitAmt < 0) {
          return res.status(400).json({ error: "Split amounts must be non-negative" });
        }
        totalCustomCents += toCents(splitAmt);
      }
      if (totalCustomCents !== toCents(expenseAmount)) {
        return res.status(400).json({
          error: "Custom split amounts must strictly equal total amount",
        });
      }
    }
  }

  next();
};

/**
 * Validates group creation payload
 */
export const validateGroupPayload = (req, res, next) => {
  const { name, participants } = req.body;
  if (!name || typeof name !== "string" || !name.trim()) {
    return res.status(400).json({ error: "Group name is required" });
  }
  if (name.trim().length > 100) {
    return res.status(400).json({ error: "Group name cannot exceed 100 characters" });
  }
  if (participants !== undefined && !Array.isArray(participants)) {
    return res.status(400).json({ error: "Participants must be an array" });
  }
  next();
};

/**
 * Validates adding participant payload
 */
export const validateParticipantPayload = (req, res, next) => {
  const { name } = req.body;
  if (!name || typeof name !== "string" || !name.trim()) {
    return res.status(400).json({ error: "Participant name is required" });
  }
  if (name.trim().length > 50) {
    return res.status(400).json({ error: "Participant name cannot exceed 50 characters" });
  }
  next();
};

/**
 * Validates settle-up payment payload
 */
export const validateSettlementPayload = (req, res, next) => {
  const { groupId, fromParticipantId, toParticipantId, amount } = req.body;
  if (!groupId) {
    return res.status(400).json({ error: "groupId is required" });
  }
  if (!fromParticipantId) {
    return res.status(400).json({ error: "fromParticipantId (debtor) is required" });
  }
  if (!toParticipantId) {
    return res.status(400).json({ error: "toParticipantId (creditor) is required" });
  }
  if (fromParticipantId === toParticipantId) {
    return res.status(400).json({ error: "Debtor and creditor cannot be the same participant" });
  }
  const numAmount = Number(amount);
  if (isNaN(numAmount) || numAmount <= 0) {
    return res.status(400).json({ error: "Amount must be a positive number" });
  }
  next();
};
