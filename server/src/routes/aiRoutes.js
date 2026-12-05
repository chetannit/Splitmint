import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import { scanReceipt } from "../controllers/aiController.js";

const router = Router();

router.use(requireAuth);
router.post("/scan-receipt", scanReceipt);

export default router;
