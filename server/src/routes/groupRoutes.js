import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import {
  validateGroupPayload,
  validateParticipantPayload,
} from "../middleware/validate.js";
import {
  listGroups,
  createGroup,
  getGroup,
  getPublicGroup,
  updateGroup,
  deleteGroup,
  addParticipant,
  updateParticipant,
  removeParticipant,
} from "../controllers/groupController.js";

const router = Router();

// Public Read-Only Share Link (no auth required)
router.get("/share/:shareToken", getPublicGroup);

// Authenticated Routes
router.use(requireAuth);

router.get("/", listGroups);
router.post("/", validateGroupPayload, createGroup);
router.get("/:groupId", getGroup);
router.put("/:groupId", updateGroup);
router.delete("/:groupId", deleteGroup);

router.post("/:groupId/participants", validateParticipantPayload, addParticipant);
router.patch("/:groupId/participants/:participantId", validateParticipantPayload, updateParticipant);
router.delete("/:groupId/participants/:participantId", removeParticipant);

export default router;
