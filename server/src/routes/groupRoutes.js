import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import {
  listGroups,
  createGroup,
  getGroup,
  updateGroup,
  deleteGroup,
  addParticipant,
  updateParticipant,
  removeParticipant,
} from "../controllers/groupController.js";

const router = Router();

router.use(requireAuth);

router.get("/", listGroups);
router.post("/", createGroup);
router.get("/:groupId", getGroup);
router.put("/:groupId", updateGroup);
router.delete("/:groupId", deleteGroup);

router.post("/:groupId/participants", addParticipant);
router.patch("/:groupId/participants/:participantId", updateParticipant);
router.delete("/:groupId/participants/:participantId", removeParticipant);

export default router;
