import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import {
  validateExpensePayload,
  validateSettlementPayload,
} from "../middleware/validate.js";
import {
  listExpenses,
  createExpense,
  recordSettlement,
  updateExpense,
  deleteExpense,
  getBalances,
} from "../controllers/expenseController.js";

const router = Router();

router.use(requireAuth);

router.get("/", listExpenses);
router.post("/", validateExpensePayload, createExpense);
router.post("/settle", validateSettlementPayload, recordSettlement);
router.get("/balances", getBalances);
router.put("/:expenseId", validateExpensePayload, updateExpense);
router.delete("/:expenseId", deleteExpense);

export default router;
