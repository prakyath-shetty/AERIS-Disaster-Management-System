import express from "express";
import {
  registerAuthority,
  loginAuthority,
  getAuthorities,
  deleteAuthority,
} from "../controllers/authController.js";
import { protect } from "../middleware/authMiddleware.js";
import { authorize } from "../middleware/roleMiddleware.js";
const router = express.Router();

router.post(
  "/register",
  protect,
  authorize("admin"),
  registerAuthority
);
router.post(
  "/login",
  loginAuthority
);
router.get(
  "/authorities",
  protect,
  authorize("admin"),
  getAuthorities
);
router.delete(
  "/authorities/:id",
  protect,
  authorize("admin"),
  deleteAuthority
);


export default router;