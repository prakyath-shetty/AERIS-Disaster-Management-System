import express from "express";
import { createSOS, getIncidents, updateIncidentStatus, } from "../controllers/incidentController.js";
import { protect } from "../middleware/authMiddleware.js";
const router = express.Router();
router.post("/sos", createSOS);
router.get("/", getIncidents);
router.put("/status/:id", updateIncidentStatus);
router.patch("/:id/status", protect, updateIncidentStatus);
export default router;
//# sourceMappingURL=incidentRoutes.js.map