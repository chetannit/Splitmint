import crypto from "crypto";
import Group from "../models/Group.js";
import Participant from "../models/Participant.js";
import Expense from "../models/Expense.js";
import User from "../models/User.js";
import { computeBalances, suggestSettlements, computeRawDebts } from "../utils/balance.js";

const getGroupSummary = async (groupId) => {
  const participants = await Participant.find({ group: groupId });
  const participantIds = participants.map((p) => p._id);
  const expenses = await Expense.find({ group: groupId });
  const balances = computeBalances(expenses, participantIds);
  const settlements = suggestSettlements(balances);
  const rawDebts = computeRawDebts(expenses, participantIds);
  const totalSpent = expenses.reduce((sum, exp) => sum + exp.amount, 0);

  return {
    totalSpent: Number(totalSpent.toFixed(2)),
    balances,
    settlements,
    rawDebts,
  };
};

export const listGroups = async (req, res, next) => {
  try {
    const groups = await Group.find({ owner: req.userId }).sort({
      createdAt: -1,
    });
    const result = [];
    for (const group of groups) {
      if (!group.shareToken) {
        group.shareToken = crypto.randomBytes(16).toString("hex");
        await group.save();
      }
      const participants = await Participant.find({ group: group._id });
      const summary = await getGroupSummary(group._id);
      result.push({
        id: group._id,
        name: group.name,
        shareToken: group.shareToken,
        participants,
        summary,
      });
    }
    res.json(result);
  } catch (err) {
    next(err);
  }
};

export const createGroup = async (req, res, next) => {
  try {
    const { name, participants = [] } = req.body;
    if (!name) {
      return res.status(400).json({ error: "Group name is required" });
    }

    const user = await User.findById(req.userId);
    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    const group = await Group.create({
      name,
      owner: user._id,
      participants: [],
    });

    const primary = await Participant.create({
      group: group._id,
      user: user._id,
      name: user.name,
      color: "#4f46e5",
      isPrimary: true,
    });

    const createdParticipants = [primary];
    for (const participant of participants) {
      if (!participant.name || !participant.name.trim()) continue;
      const created = await Participant.create({
        group: group._id,
        name: participant.name.trim(),
        color: participant.color || "#06b6d4",
        avatar: participant.avatar,
      });
      createdParticipants.push(created);
    }

    group.participants = createdParticipants.map((p) => p._id);
    if (!group.shareToken) {
      group.shareToken = crypto.randomBytes(16).toString("hex");
    }
    await group.save();

    res.status(201).json({
      id: group._id,
      name: group.name,
      shareToken: group.shareToken,
      participants: createdParticipants,
    });
  } catch (err) {
    next(err);
  }
};

export const getGroup = async (req, res, next) => {
  try {
    const group = await Group.findOne({
      _id: req.params.groupId,
      owner: req.userId,
    });
    if (!group) {
      return res.status(404).json({ error: "Group not found" });
    }
    if (!group.shareToken) {
      group.shareToken = crypto.randomBytes(16).toString("hex");
      await group.save();
    }
    const participants = await Participant.find({ group: group._id });
    const summary = await getGroupSummary(group._id);

    res.json({
      id: group._id,
      name: group.name,
      shareToken: group.shareToken,
      participants,
      summary,
    });
  } catch (err) {
    next(err);
  }
};

export const getPublicGroup = async (req, res, next) => {
  try {
    const { shareToken } = req.params;
    if (!shareToken) {
      return res.status(400).json({ error: "Share token is required" });
    }
    const group = await Group.findOne({ shareToken });
    if (!group) {
      return res.status(404).json({ error: "Shared group not found or link expired" });
    }
    const participants = await Participant.find({ group: group._id });
    const expenses = await Expense.find({ group: group._id })
      .sort({ date: -1 })
      .populate("payer");
    const summary = await getGroupSummary(group._id);

    res.json({
      id: group._id,
      name: group.name,
      shareToken: group.shareToken,
      participants,
      expenses,
      summary,
      isReadOnly: true,
    });
  } catch (err) {
    next(err);
  }
};

export const updateGroup = async (req, res, next) => {
  try {
    const { name } = req.body;
    const group = await Group.findOne({
      _id: req.params.groupId,
      owner: req.userId,
    });
    if (!group) {
      return res.status(404).json({ error: "Group not found" });
    }
    if (name) group.name = name;
    await group.save();
    res.json({ id: group._id, name: group.name });
  } catch (err) {
    next(err);
  }
};

export const deleteGroup = async (req, res, next) => {
  try {
    const group = await Group.findOne({
      _id: req.params.groupId,
      owner: req.userId,
    });
    if (!group) {
      return res.status(404).json({ error: "Group not found" });
    }
    await Expense.deleteMany({ group: group._id });
    await Participant.deleteMany({ group: group._id });
    await group.deleteOne();
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
};

export const addParticipant = async (req, res, next) => {
  try {
    const { name, color, avatar } = req.body;
    if (!name) {
      return res.status(400).json({ error: "Participant name is required" });
    }
    const group = await Group.findOne({
      _id: req.params.groupId,
      owner: req.userId,
    });
    if (!group) {
      return res.status(404).json({ error: "Group not found" });
    }
    const participant = await Participant.create({
      group: group._id,
      name: name.trim(),
      color: color || "#10b981",
      avatar,
    });
    group.participants.push(participant._id);
    await group.save();
    res.status(201).json(participant);
  } catch (err) {
    next(err);
  }
};

export const updateParticipant = async (req, res, next) => {
  try {
    const { name, color, avatar } = req.body;
    const participant = await Participant.findById(req.params.participantId);
    if (!participant) {
      return res.status(404).json({ error: "Participant not found" });
    }
    if (participant.isPrimary && name) {
      return res
        .status(400)
        .json({ error: "Primary participant name is tied to user" });
    }
    if (name) participant.name = name;
    if (color !== undefined) participant.color = color;
    if (avatar !== undefined) participant.avatar = avatar;
    await participant.save();
    res.json(participant);
  } catch (err) {
    next(err);
  }
};

export const removeParticipant = async (req, res, next) => {
  try {
    const participant = await Participant.findById(req.params.participantId);
    if (!participant) {
      return res.status(404).json({ error: "Participant not found" });
    }
    if (participant.isPrimary) {
      return res
        .status(400)
        .json({ error: "Primary participant cannot be removed" });
    }
    const linkedExpense = await Expense.findOne({
      $or: [
        { payer: participant._id },
        { "splits.participant": participant._id },
      ],
    });
    if (linkedExpense) {
      return res.status(409).json({
        error: "Participant has linked expenses. Update or delete them first.",
      });
    }
    await Group.updateOne(
      { _id: participant.group },
      { $pull: { participants: participant._id } },
    );
    await participant.deleteOne();
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
};
