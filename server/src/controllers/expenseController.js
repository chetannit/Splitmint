import Expense from "../models/Expense.js";
import Group from "../models/Group.js";
import Participant from "../models/Participant.js";
import { computeBalances, suggestSettlements } from "../utils/balance.js";

const validateSplits = (splitMode, splits, amount) => {
  if (!Array.isArray(splits) || splits.length === 0) {
    return "At least one split participant is required";
  }
  if (splitMode === "custom") {
    const total = splits.reduce((sum, split) => sum + (split.amount || 0), 0);
    if (Math.abs(total - amount) > 0.01) {
      return "Custom split must equal total amount";
    }
  }
  if (splitMode === "percentage") {
    const total = splits.reduce(
      (sum, split) => sum + (split.percentage || 0),
      0,
    );
    if (Math.abs(total - 100) > 0.01) {
      return "Percentage split must equal 100%";
    }
  }
  return null;
};

const buildExpenseQuery = (req) => {
  const query = {};
  if (req.query.groupId) {
    query.group = req.query.groupId;
  }
  if (req.query.text) {
    query.description = { $regex: req.query.text, $options: "i" };
  }
  if (req.query.participantId) {
    query.$or = [
      { payer: req.query.participantId },
      { "splits.participant": req.query.participantId },
    ];
  }
  if (req.query.minAmount || req.query.maxAmount) {
    query.amount = {};
    if (req.query.minAmount) query.amount.$gte = Number(req.query.minAmount);
    if (req.query.maxAmount) query.amount.$lte = Number(req.query.maxAmount);
  }
  if (req.query.dateFrom || req.query.dateTo) {
    query.date = {};
    if (req.query.dateFrom) query.date.$gte = new Date(req.query.dateFrom);
    if (req.query.dateTo) query.date.$lte = new Date(req.query.dateTo);
  }
  return query;
};

export const listExpenses = async (req, res, next) => {
  try {
    const query = buildExpenseQuery(req);
    const expenses = await Expense.find(query)
      .sort({ date: -1 })
      .populate("payer");
    res.json(expenses);
  } catch (err) {
    next(err);
  }
};

export const createExpense = async (req, res, next) => {
  try {
    const { groupId, payerId, amount, description, date, splitMode, splits } =
      req.body;
    if (
      !groupId ||
      !payerId ||
      !amount ||
      !description ||
      !date ||
      !splitMode
    ) {
      return res.status(400).json({ error: "Missing required fields" });
    }
    const group = await Group.findOne({ _id: groupId, owner: req.userId });
    if (!group) {
      return res.status(404).json({ error: "Group not found" });
    }
    const validation = validateSplits(splitMode, splits, Number(amount));
    if (validation) {
      return res.status(400).json({ error: validation });
    }
    const expense = await Expense.create({
      group: group._id,
      payer: payerId,
      amount,
      description,
      date,
      splitMode,
      splits,
    });
    res.status(201).json(expense);
  } catch (err) {
    next(err);
  }
};

export const updateExpense = async (req, res, next) => {
  try {
    const expense = await Expense.findById(req.params.expenseId);
    if (!expense) {
      return res.status(404).json({ error: "Expense not found" });
    }
    const { amount, description, date, splitMode, splits, payerId } = req.body;
    if (amount !== undefined) expense.amount = amount;
    if (description) expense.description = description;
    if (date) expense.date = date;
    if (splitMode) expense.splitMode = splitMode;
    if (splits) expense.splits = splits;
    if (payerId) expense.payer = payerId;

    const validation = validateSplits(
      expense.splitMode,
      expense.splits,
      Number(expense.amount),
    );
    if (validation) {
      return res.status(400).json({ error: validation });
    }

    await expense.save();
    res.json(expense);
  } catch (err) {
    next(err);
  }
};

export const deleteExpense = async (req, res, next) => {
  try {
    const expense = await Expense.findById(req.params.expenseId);
    if (!expense) {
      return res.status(404).json({ error: "Expense not found" });
    }
    await expense.deleteOne();
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
};

export const getBalances = async (req, res, next) => {
  try {
    const { groupId } = req.query;
    if (!groupId) {
      return res.status(400).json({ error: "groupId is required" });
    }
    const participants = await Participant.find({ group: groupId });
    const expenses = await Expense.find({ group: groupId });
    const balances = computeBalances(
      expenses,
      participants.map((p) => p._id),
    );
    const settlements = suggestSettlements(balances);
    res.json({ balances, settlements });
  } catch (err) {
    next(err);
  }
};
