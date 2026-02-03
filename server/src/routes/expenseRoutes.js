import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import {
  listExpenses,
  createExpense,
  updateExpense,
  deleteExpense,
  getBalances,
} from "../controllers/expenseController.js";

const router = Router();

router.use(requireAuth);

router.get("/", listExpenses);
router.post("/", createExpense);
router.get("/balances", getBalances);
router.put("/:expenseId", updateExpense);
router.delete("/:expenseId", deleteExpense);

export default router;
