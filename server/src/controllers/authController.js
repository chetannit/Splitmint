import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import Group from "../models/Group.js";
import Participant from "../models/Participant.js";
import Expense from "../models/Expense.js";

const signToken = (userId) =>
  jwt.sign({ sub: userId }, process.env.JWT_SECRET, { expiresIn: "7d" });

export const register = async (req, res, next) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) {
      return res
        .status(400)
        .json({ error: "Name, email, and password are required" });
    }
    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(409).json({ error: "Email already registered" });
    }
    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({ name, email, passwordHash });
    const token = signToken(user._id.toString());
    res.status(201).json({
      token,
      user: { id: user._id, name: user.name, email: user.email },
    });
  } catch (err) {
    next(err);
  }
};

export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: "Email and password are required" });
    }
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ error: "Invalid credentials" });
    }
    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) {
      return res.status(401).json({ error: "Invalid credentials" });
    }
    const token = signToken(user._id.toString());
    res.json({
      token,
      user: { id: user._id, name: user.name, email: user.email },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * One-Click Demo Mode Login & On-the-Fly Seeder
 * Populates two realistic groups ("Goa Trip 2026" & "Apartment 4B")
 * with 12+ categorized expenses, diverse split modes, and working settlements.
 */
export const demoLogin = async (req, res, next) => {
  try {
    const demoEmail = "demo@splitmint.app";
    let user = await User.findOne({ email: demoEmail });

    if (!user) {
      const passwordHash = await bcrypt.hash("DemoUserSplitMint2026!", 10);
      user = await User.create({
        name: "Alex Morgan (Demo)",
        email: demoEmail,
        passwordHash,
      });
    }

    const existingGroups = await Group.find({ owner: user._id });
    if (existingGroups.length === 0) {
      const now = new Date();
      const day = (d) => new Date(now.getTime() - d * 24 * 60 * 60 * 1000);

      // Group 1: Goa Trip 2026 (6 participants)
      const group1 = await Group.create({
        name: "Goa Trip 2026",
        owner: user._id,
        participants: [],
      });

      const p1_alex = await Participant.create({
        group: group1._id,
        user: user._id,
        name: "Alex Morgan",
        color: "#4f46e5",
        isPrimary: true,
      });
      const p1_rahul = await Participant.create({
        group: group1._id,
        name: "Rahul Verma",
        color: "#f97316",
      });
      const p1_sneha = await Participant.create({
        group: group1._id,
        name: "Sneha Patel",
        color: "#ec4899",
      });
      const p1_rohan = await Participant.create({
        group: group1._id,
        name: "Rohan Nair",
        color: "#10b981",
      });
      const p1_priya = await Participant.create({
        group: group1._id,
        name: "Priya Sharma",
        color: "#8b5cf6",
      });
      const p1_vikram = await Participant.create({
        group: group1._id,
        name: "Vikram Malhotra",
        color: "#06b6d4",
      });

      const g1_members = [p1_alex, p1_rahul, p1_sneha, p1_rohan, p1_priya, p1_vikram];
      group1.participants = g1_members.map((p) => p._id);
      await group1.save();

      await Expense.create([
        {
          group: group1._id,
          payer: p1_alex._id,
          amount: 1800.0,
          description: "Private Pool Beach Villa (3 Nights)",
          date: day(4),
          splitMode: "equal",
          splits: g1_members.map((p) => ({ participant: p._id })),
          category: "Rent & Utilities",
        },
        {
          group: group1._id,
          payer: p1_rahul._id,
          amount: 240.0,
          description: "Beach Shack Seafood & Drinks",
          date: day(3),
          splitMode: "equal",
          splits: g1_members.map((p) => ({ participant: p._id })),
          category: "Food & Drink",
        },
        {
          group: group1._id,
          payer: p1_vikram._id,
          amount: 450.0,
          description: "Scuba Diving & Jet Ski Rental",
          date: day(3),
          splitMode: "custom",
          splits: [
            { participant: p1_alex._id, amount: 100 },
            { participant: p1_rahul._id, amount: 100 },
            { participant: p1_sneha._id, amount: 100 },
            { participant: p1_rohan._id, amount: 50 },
            { participant: p1_priya._id, amount: 50 },
            { participant: p1_vikram._id, amount: 50 },
          ],
          category: "Entertainment",
        },
        {
          group: group1._id,
          payer: p1_sneha._id,
          amount: 120.0,
          description: "Scooter Rentals & Petrol",
          date: day(2),
          splitMode: "equal",
          splits: [
            { participant: p1_alex._id },
            { participant: p1_rahul._id },
            { participant: p1_sneha._id },
            { participant: p1_rohan._id },
          ],
          category: "Travel",
        },
        {
          group: group1._id,
          payer: p1_priya._id,
          amount: 180.0,
          description: "Sunset Cocktails at Vagator",
          date: day(2),
          splitMode: "percentage",
          splits: [
            { participant: p1_alex._id, percentage: 20 },
            { participant: p1_rahul._id, percentage: 20 },
            { participant: p1_sneha._id, percentage: 20 },
            { participant: p1_rohan._id, percentage: 20 },
            { participant: p1_priya._id, percentage: 20 },
          ],
          category: "Food & Drink",
        },
        {
          group: group1._id,
          payer: p1_rohan._id,
          amount: 90.0,
          description: "Supermarket Snacks & Mineral Water",
          date: day(1),
          splitMode: "equal",
          splits: g1_members.map((p) => ({ participant: p._id })),
          category: "Shopping",
        },
        {
          group: group1._id,
          payer: p1_rahul._id,
          amount: 75.0,
          description: "Airport Innova Taxi Transfer",
          date: day(1),
          splitMode: "equal",
          splits: [
            { participant: p1_alex._id },
            { participant: p1_rahul._id },
            { participant: p1_sneha._id },
          ],
          category: "Travel",
        },
      ]);

      // Group 2: Apartment 4B (4 participants)
      const group2 = await Group.create({
        name: "Apartment 4B",
        owner: user._id,
        participants: [],
      });

      const p2_alex = await Participant.create({
        group: group2._id,
        user: user._id,
        name: "Alex Morgan",
        color: "#4f46e5",
        isPrimary: true,
      });
      const p2_david = await Participant.create({
        group: group2._id,
        name: "David Chen",
        color: "#3b82f6",
      });
      const p2_sarah = await Participant.create({
        group: group2._id,
        name: "Sarah Jenkins",
        color: "#10b981",
      });
      const p2_maya = await Participant.create({
        group: group2._id,
        name: "Maya Lin",
        color: "#f59e0b",
      });

      const g2_members = [p2_alex, p2_david, p2_sarah, p2_maya];
      group2.participants = g2_members.map((p) => p._id);
      await group2.save();

      await Expense.create([
        {
          group: group2._id,
          payer: p2_alex._id,
          amount: 80.0,
          description: "Monthly High-Speed Fiber Internet",
          date: day(10),
          splitMode: "equal",
          splits: g2_members.map((p) => ({ participant: p._id })),
          category: "Rent & Utilities",
        },
        {
          group: group2._id,
          payer: p2_sarah._id,
          amount: 260.0,
          description: "Costco Bulk Groceries & Cleaning Supplies",
          date: day(7),
          splitMode: "equal",
          splits: g2_members.map((p) => ({ participant: p._id })),
          category: "Shopping",
        },
        {
          group: group2._id,
          payer: p2_david._id,
          amount: 120.0,
          description: "Apartment Bi-Weekly Deep Cleaning",
          date: day(5),
          splitMode: "equal",
          splits: g2_members.map((p) => ({ participant: p._id })),
          category: "Rent & Utilities",
        },
        {
          group: group2._id,
          payer: p2_maya._id,
          amount: 45.0,
          description: "Living Room Streaming Subscription",
          date: day(3),
          splitMode: "equal",
          splits: g2_members.map((p) => ({ participant: p._id })),
          category: "Entertainment",
        },
        {
          group: group2._id,
          payer: p2_alex._id,
          amount: 110.0,
          description: "Friday Thai Takeout & Dessert",
          date: day(1),
          splitMode: "custom",
          splits: [
            { participant: p2_alex._id, amount: 30 },
            { participant: p2_david._id, amount: 30 },
            { participant: p2_sarah._id, amount: 25 },
            { participant: p2_maya._id, amount: 25 },
          ],
          category: "Food & Drink",
        },
      ]);
    }

    const token = signToken(user._id.toString());
    res.json({
      token,
      user: { id: user._id, name: user.name, email: user.email },
      isDemo: true,
    });
  } catch (err) {
    next(err);
  }
};
