import express from "express";
import {
  createResource,
  getResources,
  getDepartmentResources,
  dispatchEmergencyResource,
  releaseEmergencyResource,
} from "../controllers/emergencyResourceController.js";

const router = express.Router();

router.post("/", createResource);

router.get("/", getResources);

router.get(
  "/department/:department",
  getDepartmentResources
);

router.patch(
  "/dispatch/:resourceId/:incidentId",
  dispatchEmergencyResource
);

router.patch(
  "/release/:resourceId",
  releaseEmergencyResource
);

export default router;