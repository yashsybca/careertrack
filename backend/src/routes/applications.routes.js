import { Router } from "express";
import {
  createApplication,
  deleteApplication,
  getApplication,
  listApplications,
  updateApplication,
} from "../controllers/applications.controller.js";
import { requireAuth } from "../middleware/auth.middleware.js";

const router = Router();

router.use(requireAuth);
router.get("/", listApplications);
router.post("/", createApplication);
router.get("/:id", getApplication);
router.patch("/:id", updateApplication);
router.delete("/:id", deleteApplication);

export default router;
