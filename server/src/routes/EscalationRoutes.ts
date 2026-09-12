import express from "express";
import{
    checkEscalationController,
    createEscalationRule,
}from "../controllers/EscalationController.js";
const router = express.Router();

router.get("/check/:incidentId",checkEscalationController);

router.post("/rules",createEscalationRule);
export default router;
