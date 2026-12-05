import { Router } from "express";
import { login, register, demoLogin } from "../controllers/authController.js";

const router = Router();

router.post("/register", register);
router.post("/login", login);
router.post("/demo", demoLogin);

export default router;
